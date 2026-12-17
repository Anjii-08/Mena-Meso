package com.back.menameso.service;


import com.back.menameso.model.Room;
import com.back.menameso.repository.RoomRepository;


public class RoomService {
    public RoomRepository roomRep;

    public boolean deleteRoom(String id){
        if(roomRep.existsById(id)){
            roomRep.deleteById(id);
            return true;
        }
        return false;
    }

    public Room findByRoomNo(String id){
        return roomRep.findByRoomNumber(id);
    }

    public Room findByUserId(String userId){
        return roomRep.findByUserId(userId);
    }

    public Room createRoom(Room room,String userId){
        Room r = findByUserId(userId);
        if(r!=null){
            deleteRoom(r.getId());
        }
        return roomRep.save(room);
    }
}
