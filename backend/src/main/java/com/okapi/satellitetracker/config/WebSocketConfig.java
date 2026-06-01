package com.okapi.satellitetracker.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.messaging.simp.config.MessageBrokerRegistry;
import org.springframework.web.socket.config.annotation.EnableWebSocketMessageBroker;
import org.springframework.web.socket.config.annotation.StompEndpointRegistry;
import org.springframework.web.socket.config.annotation.WebSocketMessageBrokerConfigurer;

/**
 * Configures STOMP. (Not native WebSocket)
 * Connect URL: ws://localhost:8080/ws
 * Subscribe to: /topic/alerts (receives Alert JSON objects pushed by the server)
 */
@Configuration
@EnableWebSocketMessageBroker
public class WebSocketConfig implements WebSocketMessageBrokerConfigurer {

    @Override
    public void configureMessageBroker(MessageBrokerRegistry config) {
        //Simple in memory broker for /topic/** destinations
        config.enableSimpleBroker("/topic");
        //Client to server messages use /app prefix
        config.setApplicationDestinationPrefixes("/app");
    }

    @Override
    public void registerStompEndpoints(StompEndpointRegistry registry) {
        //Expose native WebSocket endpoint
        registry.addEndpoint("/ws").setAllowedOriginPatterns("*");
    }
}
