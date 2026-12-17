package com.back.menameso.model;

import lombok.Getter;
import lombok.Setter;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.util.ArrayList;
import java.util.List;

@Getter
@Setter
@Document("room")
public class Room {

    @Id
    private String id;

    private int roomNumber;
    private int expiresIn;
    private User creator;
    private String password;
    private int peopleCount;
    private List<User> members;


    public Room(int roomNumber, int expiresIn, User creator, String password, int peopleCount) {
        this.roomNumber = roomNumber;
        this.expiresIn = expiresIn;
        this.creator = creator;
        this.password = password;
        this.peopleCount = peopleCount;
        this.members = new ArrayList<>();
        members.add(creator);
    }
}
