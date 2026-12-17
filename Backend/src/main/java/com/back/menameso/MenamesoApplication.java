package com.back.menameso;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class MenamesoApplication {

	public static void main(String[] args) {

		SpringApplication.run(MenamesoApplication.class, args);
		//ApplicationContext context = SpringApplication.run(MenamesoApplication.class, args);
		System.out.println("Menameso Application Started");
	}

}
