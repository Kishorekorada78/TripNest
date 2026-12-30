package com.tripnest.backend.security;

import com.tripnest.backend.entity.User;
import com.tripnest.backend.entity.enums.Role;
import com.tripnest.backend.repository.UserRepository;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Lazy;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.security.web.authentication.SimpleUrlAuthenticationSuccessHandler;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.util.UUID;

@Component
public class OAuth2AuthenticationSuccessHandler extends SimpleUrlAuthenticationSuccessHandler {

    private final UserRepository userRepository;
    private final JwtService jwtService;
    private final PasswordEncoder passwordEncoder;

    public OAuth2AuthenticationSuccessHandler(UserRepository userRepository,
                                               JwtService jwtService,
                                               @Lazy PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.jwtService = jwtService;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void onAuthenticationSuccess(HttpServletRequest request,
                                        HttpServletResponse response,
                                        Authentication authentication) throws IOException, ServletException {
        
        OAuth2User oAuth2User = (OAuth2User) authentication.getPrincipal();
        String email = oAuth2User.getAttribute("email");
        String name = oAuth2User.getAttribute("name");

        if (email == null) {
            response.sendRedirect("http://localhost:5173/login?error=email_not_provided");
            return;
        }

        User user = userRepository.findByEmail(email).orElse(null);

        if (user == null) {
            // New user registration via Google OAuth2
            String displayName = name != null ? name : email.split("@")[0];
            user = User.builder()
                    .fullName(displayName)
                    .email(email)
                    .password(passwordEncoder.encode(UUID.randomUUID().toString()))
                    .role(Role.TRAVELER)
                    .enabled(true)
                    .build();
            userRepository.save(user);
        }

        // Generate TripNest JWT token
        String token = jwtService.generateToken(user.getEmail());

        // Redirect back to frontend login interceptor
        String redirectUrl = "http://localhost:5173/login?token=" + token;
        getRedirectStrategy().sendRedirect(request, response, redirectUrl);
    }
}
