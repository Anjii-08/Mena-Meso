package com.back.menameso.model;

import lombok.Getter;
import lombok.Setter;
import org.springframework.stereotype.Component;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@Setter
@Getter
@Component
@RestController
public class Glass {
    private Double length= 100.0;
    private Double width= 10.0;



    @RequestMapping("/glass")
    public Glass returnBean(){
        return this;
    }

}
