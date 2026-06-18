package com.example.demo;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class DemoApplication {

  public static void main(String[] args) {
    String dbPass = System.getenv("DB_PASSWORD");
    SpringApplication.run(DemoApplication.class, args);
  }
}
