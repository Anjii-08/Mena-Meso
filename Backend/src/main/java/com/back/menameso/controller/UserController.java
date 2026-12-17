package com.back.menameso.controller;
import com.back.menameso.model.User;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import com.back.menameso.service.UserService;

import java.util.List;

@RestController
@RequestMapping("/user")
public class UserController {
    public UserService userSer;

    public UserController(UserService userSer) {
        this.userSer = userSer;
    }

    @GetMapping
    public ResponseEntity<List<User>> getUser(){
        return ResponseEntity.ok(userSer.getUsers());
    }

    @PostMapping
    public ResponseEntity<User> addUser(@RequestBody User user){
        return ResponseEntity.ok(userSer.saveUser(user));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteUser(@PathVariable String id){
            if(!userSer.deleteUser(id)){
                return ResponseEntity.badRequest().build();
            }
            return ResponseEntity.ok().build();
    }

}
