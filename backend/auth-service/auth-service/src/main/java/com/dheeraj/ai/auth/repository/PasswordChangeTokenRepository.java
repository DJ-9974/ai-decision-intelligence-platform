package com.dheeraj.ai.auth.repository;

import com.dheeraj.ai.auth.entity.PasswordChangeToken;
import com.dheeraj.ai.auth.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface PasswordChangeTokenRepository extends JpaRepository<PasswordChangeToken, Long> {

    Optional<PasswordChangeToken> findTopByUserOrderByExpiryDateDesc(User user);

    Optional<PasswordChangeToken> findByToken(String token);

    void deleteByUser(User user);
}
