package com.back.menameso.controller;

import com.back.menameso.model.Room;
import com.back.menameso.service.RoomService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/room")
public class RoomController {
    public RoomService roomService;
    public RoomController(RoomService roomService){
        this.roomService = roomService;
    }

    @PostMapping
    public ResponseEntity<Room> createRoom(@RequestBody Room room,@RequestBody String userId){
        return ResponseEntity.ok(roomService.createRoom(room,userId));
    }

    @GetMapping("/{roomNo}")
    public ResponseEntity<Room> getRoomByRoomNo(@PathVariable String roomNo){
        return ResponseEntity.ok(roomService.findByRoomNo(roomNo));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteRoom(@PathVariable String id){
        if(roomService.deleteRoom(id)){
            return ResponseEntity.ok().build();
        }
        return ResponseEntity.notFound().build();
    }
}
