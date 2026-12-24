package com.back.menameso.repository;

import com.back.menameso.model.Player;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;
import java.util.Optional;

public interface PlayerRepository extends MongoRepository<Player, String> {
    List<Player> findByRoomId(String roomId);
    Optional<Player> findByIdAndRoomId(String id, String roomId);
    void deleteByRoomId(String roomId);
}
