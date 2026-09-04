package com.dheeraj.ai.auth.repository;

import com.dheeraj.ai.auth.entity.PasswordResetToken;
import com.dheeraj.ai.auth.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface PasswordResetTokenRepository extends JpaRepository<PasswordResetToken, Long> {
    Optional<PasswordResetToken> findByToken(String token);
    Optional<PasswordResetToken> findTopByUserOrderByExpiryDateDesc(User user);
    void deleteByUser(User user);
}
