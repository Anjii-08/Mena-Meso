package com.back.menameso.service;

import com.back.menameso.model.Player;
import com.back.menameso.model.Room;
import com.back.menameso.repository.PlayerRepository;
import com.back.menameso.repository.RoomRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.security.SecureRandom;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

@Service
public class RoomService {
    private static final SecureRandom RANDOM = new SecureRandom();
    private static final String CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

    private final RoomRepository roomRepository;
    private final PlayerRepository playerRepository;

    public RoomService(RoomRepository roomRepository, PlayerRepository playerRepository) {
        this.roomRepository = roomRepository;
        this.playerRepository = playerRepository;
    }

    public record CreatedRoom(Room room, Player host) {}

    public CreatedRoom createRoom(String displayName, int maxPlayers) {
        if (displayName == null || displayName.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "displayName is required");
        }
        if (maxPlayers < 2 || maxPlayers > 50) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "maxPlayers must be between 2 and 50");
        }

        String code;
        do {
            code = generateCode();
        } while (roomRepository.existsByCode(code));

        Room room = new Room(code, null, maxPlayers);
        room.setExpiresAt(Instant.now().plus(24, ChronoUnit.HOURS));
        room = roomRepository.save(room);

        Player host = new Player(room.getId(), displayName.trim(), generateToken());
        host = playerRepository.save(host);
        room.setHostPlayerId(host.getId());
        return new CreatedRoom(roomRepository.save(room), host);
    }

    public Player joinRoom(String code, String displayName) {
        Room room = findByCode(code);
        if (playerRepository.findByRoomId(room.getId()).size() >= room.getMaxPlayers()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Room is full");
        }
        if (displayName == null || displayName.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "displayName is required");
        }
        return playerRepository.save(new Player(room.getId(), displayName.trim(), generateToken()));
    }

    public Room findByCode(String code) {
        if (code == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Room code is required");
        }
        return roomRepository.findByCode(code.toUpperCase(Locale.ROOT))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Room not found"));
    }

    public List<Player> players(String code) {
        Room room = findByCode(code);
        return playerRepository.findByRoomId(room.getId());
    }

    public Player requirePlayer(String code, String playerId, String sessionToken) {
        Room room = findByCode(code);
        Player player = playerRepository.findByIdAndRoomId(playerId, room.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Player not found"));
        if (sessionToken == null || !sessionToken.equals(player.getSessionToken())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid session token");
        }
        return player;
    }

    public void updateWater(String code, String playerId, String sessionToken, double amount) {
        Player player = requirePlayer(code, playerId, sessionToken);
        if (amount <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Amount must be positive");
        }
        if (amount > player.getBottleRemainingMl()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Not enough water in bottle");
        }
        player.setBottleRemainingMl(player.getBottleRemainingMl() - amount);
        player.setCupMl(player.getCupMl() + amount);
        playerRepository.save(player);
    }

    public void discard(String code, String playerId, String sessionToken) {
        Player player = requirePlayer(code, playerId, sessionToken);
        player.setBottleRemainingMl(player.getBottleRemainingMl() + player.getCupMl());
        player.setCupMl(0);
        playerRepository.save(player);
    }

    public void confirm(String code, String playerId, String sessionToken) {
        Player player = requirePlayer(code, playerId, sessionToken);
        player.setConfirmed(true);
        playerRepository.save(player);
    }

    public void startRound(String code) {
        Room room = findByCode(code);
        for (Player player : playerRepository.findByRoomId(room.getId())) {
            player.setCupMl(0);
            player.setConfirmed(false);
            playerRepository.save(player);
        }
        room.setStatus("IN_PROGRESS");
        room.setRoundPhase("POURING");
        room.setRoundEndsAt(Instant.now().plus(30, ChronoUnit.SECONDS));
        roomRepository.save(room);
    }

    public void resolveRound(String code) {
        Room room = findByCode(code);
        List<Player> players = playerRepository.findByRoomId(room.getId());
        if (players.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "No players in room");
        }
        if (players.stream().anyMatch(player -> !player.isConfirmed())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Not all players have confirmed");
        }

        double highestCup = players.stream().mapToDouble(Player::getCupMl).max().orElse(0);
        List<String> winners = new ArrayList<>();
        for (Player player : players) {
            if (Math.abs(player.getCupMl() - highestCup) < 0.0001) {
                winners.add(player.getId());
                player.setRoundWins(player.getRoundWins() + 1);
                playerRepository.save(player);
            }
        }
        room.getRoundWinners().put(String.valueOf(room.getRoundNumber()), winners);

        if (room.getRoundNumber() >= 5) {
            room.setStatus("MATCH_COMPLETE");
            room.setRoundPhase("COMPLETE");
        } else {
            room.setRoundNumber(room.getRoundNumber() + 1);
            room.setRoundPhase("WAITING");
        }
        roomRepository.save(room);
    }

    public boolean deleteRoom(String id) {
        if (!roomRepository.existsById(id)) {
            return false;
        }
        playerRepository.deleteByRoomId(id);
        roomRepository.deleteById(id);
        return true;
    }

    private String generateCode() {
        StringBuilder code = new StringBuilder();
        for (int i = 0; i < 6; i++) {
            code.append(CODE_CHARS.charAt(RANDOM.nextInt(CODE_CHARS.length())));
        }
        return code.toString();
    }

    private String generateToken() {
        byte[] bytes = new byte[24];
        RANDOM.nextBytes(bytes);
        StringBuilder token = new StringBuilder();
        for (byte value : bytes) {
            token.append(String.format("%02x", value));
        }
        return token.toString();
    }
}
