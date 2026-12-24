package com.back.menameso.model;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

@Getter
@Setter
@NoArgsConstructor
@Document("room")
public class Room {
    @Id
    private String id;

    private String code;
    private String hostPlayerId;
    private int maxPlayers;
    private String status = "WAITING";
    private int roundNumber = 1;
    private String roundPhase = "WAITING";
    private Instant roundEndsAt;
    private Instant expiresAt;
    private Map<String, java.util.List<String>> roundWinners = new LinkedHashMap<>();

    public Room(String code, String hostPlayerId, int maxPlayers) {
        this.code = code;
        this.hostPlayerId = hostPlayerId;
        this.maxPlayers = maxPlayers;
    }
}
