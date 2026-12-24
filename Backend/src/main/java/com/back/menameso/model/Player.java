package com.back.menameso.model;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

@Getter
@Setter
@NoArgsConstructor
@Document("player")
public class Player {
    @Id
    private String id;

    private String roomId;
    private String displayName;
    private String sessionToken;
    private boolean connected = true;
    private double bottleRemainingMl = 1000.0;
    private double cupMl;
    private boolean confirmed;
    private int roundWins;

    public Player(String roomId, String displayName, String sessionToken) {
        this.roomId = roomId;
        this.displayName = displayName;
        this.sessionToken = sessionToken;
    }
}
