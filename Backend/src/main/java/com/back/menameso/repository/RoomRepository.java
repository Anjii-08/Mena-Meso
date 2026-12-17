package com.back.menameso.repository;

import com.back.menameso.model.Room;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface RoomRepository extends MongoRepository<Room, String> {

    Room findByUserId(String userId);
    Room findByRoomNumber(String roomNumber);
}
