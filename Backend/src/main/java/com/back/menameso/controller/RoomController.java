package com.back.menameso.controller;

import com.back.menameso.model.Player;
import com.back.menameso.model.Room;
import com.back.menameso.service.RoomService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/rooms")
public class RoomController {
    private final RoomService roomService;

    public RoomController(RoomService roomService) {
        this.roomService = roomService;
    }

    public record CreateRequest(String displayName, Integer maxPlayers) {}
    public record JoinRequest(String displayName) {}
    public record AmountRequest(double amount) {}
    public record CreatedResponse(Room room, Player host) {}
    public record JoinedResponse(Room room, Player player) {}
    public record PlayerState(
            String id,
            String displayName,
            boolean connected,
            double bottleRemainingMl,
            double cupMl,
            boolean confirmed,
            int roundWins
    ) {}
    public record RoomState(Room room, List<PlayerState> players) {}

    @PostMapping
    public ResponseEntity<CreatedResponse> createRoom(@RequestBody CreateRequest request) {
        RoomService.CreatedRoom created = roomService.createRoom(
                request.displayName(),
                request.maxPlayers() == null ? 8 : request.maxPlayers()
        );
        return ResponseEntity.ok(new CreatedResponse(created.room(), created.host()));
    }

    @PostMapping("/{code}/join")
    public ResponseEntity<JoinedResponse> joinRoom(
            @PathVariable String code,
            @RequestBody JoinRequest request
    ) {
        Player player = roomService.joinRoom(code, request.displayName());
        return ResponseEntity.ok(new JoinedResponse(roomService.findByCode(code), player));
    }

    @GetMapping("/{code}")
    public ResponseEntity<RoomState> getRoom(@PathVariable String code) {
        Room room = roomService.findByCode(code);
        List<PlayerState> players = roomService.players(code).stream()
                .map(player -> new PlayerState(
                        player.getId(),
                        player.getDisplayName(),
                        player.isConnected(),
                        player.getBottleRemainingMl(),
                        player.getCupMl(),
                        player.isConfirmed(),
                        player.getRoundWins()
                ))
                .toList();
        return ResponseEntity.ok(new RoomState(room, players));
    }

    @PostMapping("/{code}/round/start")
    public ResponseEntity<Void> startRound(@PathVariable String code) {
        roomService.startRound(code);
        return ResponseEntity.ok().build();
    }

    @PostMapping("/{code}/players/{playerId}/water")
    public ResponseEntity<Void> addWater(
            @PathVariable String code,
            @PathVariable String playerId,
            @RequestHeader("X-Session-Token") String sessionToken,
            @RequestBody AmountRequest request
    ) {
        roomService.updateWater(code, playerId, sessionToken, request.amount());
        return ResponseEntity.ok().build();
    }

    @PostMapping("/{code}/players/{playerId}/discard")
    public ResponseEntity<Void> discard(
            @PathVariable String code,
            @PathVariable String playerId,
            @RequestHeader("X-Session-Token") String sessionToken
    ) {
        roomService.discard(code, playerId, sessionToken);
        return ResponseEntity.ok().build();
    }

    @PostMapping("/{code}/players/{playerId}/confirm")
    public ResponseEntity<Void> confirm(
            @PathVariable String code,
            @PathVariable String playerId,
            @RequestHeader("X-Session-Token") String sessionToken
    ) {
        roomService.confirm(code, playerId, sessionToken);
        return ResponseEntity.ok().build();
    }

    @PostMapping("/{code}/round/resolve")
    public ResponseEntity<Void> resolveRound(@PathVariable String code) {
        roomService.resolveRound(code);
        return ResponseEntity.ok().build();
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteRoom(@PathVariable String id) {
        return roomService.deleteRoom(id)
                ? ResponseEntity.ok().build()
                : ResponseEntity.notFound().build();
    }
}
