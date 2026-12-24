package com.back.menameso.repository;

import com.back.menameso.model.Room;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.Optional;

public interface RoomRepository extends MongoRepository<Room, String> {
    Optional<Room> findByCode(String code);
    boolean existsByCode(String code);
}
