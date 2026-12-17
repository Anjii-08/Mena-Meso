package com.back.menameso.service;
import com.back.menameso.model.User;
import com.back.menameso.repository.UserRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class UserService {
    public UserRepository userRepo;

    public UserService(UserRepository userRepo) {
        this.userRepo = userRepo;
    }

    public List<User> getUsers(){
        return userRepo.findAll();
    }

    public User saveUser(User user){
        return userRepo.save(user);
    }

    public boolean deleteUser(String id){
        if(userRepo.existsById(id)){
            userRepo.deleteById(id);
            return true;
        }
        return false;

    }
}
