package com.dheeraj.ai.auth.repository;

import com.dheeraj.ai.auth.entity.EmailVerificationToken;
import com.dheeraj.ai.auth.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface EmailVerificationTokenRepository extends JpaRepository<EmailVerificationToken, Long> {
    Optional<EmailVerificationToken> findByToken(String token);
    Optional<EmailVerificationToken> findTopByUserOrderByExpiryDateDesc(User user);
    void deleteByUser(User user);
}
