package com.dheeraj.ai.auth;

import com.dheeraj.ai.auth.controller.DatasetController;
import com.dheeraj.ai.auth.controller.UserController;
import com.dheeraj.ai.auth.dto.ApiResponse;
import com.dheeraj.ai.auth.dto.UserDataExportDto;
import com.dheeraj.ai.auth.entity.*;
import com.dheeraj.ai.auth.exception.ResourceNotFoundException;
import com.dheeraj.ai.auth.repository.*;
import com.dheeraj.ai.auth.service.DatasetService;
import com.dheeraj.ai.auth.service.UserService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;

import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDateTime;
import java.util.Collections;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

import org.springframework.security.core.context.SecurityContextHolder;

@SpringBootTest
@Transactional
class UserDataExportAndDeleteTest {

    @Autowired
    private UserController userController;

    @Autowired
    private DatasetController datasetController;

    @Autowired
    private UserService userService;

    @Autowired
    private DatasetService datasetService;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private DatasetRepository datasetRepository;

    @Autowired
    private DatasetColumnRepository datasetColumnRepository;

    @Autowired
    private AnalysisResultRepository analysisResultRepository;

    @Autowired
    private InsightRepository insightRepository;

    @Autowired
    private PredictionRepository predictionRepository;

    @Autowired
    private NotificationRepository notificationRepository;

    @Autowired
    private RefreshTokenRepository refreshTokenRepository;

    @Autowired
    private PasswordResetTokenRepository passwordResetTokenRepository;

    @Autowired
    private EmailVerificationTokenRepository emailVerificationTokenRepository;

    @Autowired
    private PasswordChangeTokenRepository passwordChangeTokenRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private User userA;
    private User userB;
    private Authentication authA;
    private Authentication authB;

    @BeforeEach
    void setUp() {
        passwordChangeTokenRepository.deleteAll();
        emailVerificationTokenRepository.deleteAll();
        passwordResetTokenRepository.deleteAll();
        refreshTokenRepository.deleteAll();
        notificationRepository.deleteAll();
        predictionRepository.deleteAll();
        insightRepository.deleteAll();
        analysisResultRepository.deleteAll();
        datasetColumnRepository.deleteAll();
        datasetRepository.deleteAll();

        // Create User A
        userA = User.builder()
                .firstName("User")
                .lastName("Alpha")
                .email("usera@example.com")
                .password(passwordEncoder.encode("SecretHash123!"))
                .role(Role.USER)
                .enabled(true)
                .accountNonLocked(true)
                .emailVerified(true)
                .build();
        userA = userRepository.save(userA);
        authA = new UsernamePasswordAuthenticationToken(userA.getEmail(), null, List.of(new SimpleGrantedAuthority("ROLE_USER")));

        // Create User B
        userB = User.builder()
                .firstName("User")
                .lastName("Beta")
                .email("userb@example.com")
                .password(passwordEncoder.encode("SecretHash456!"))
                .role(Role.USER)
                .enabled(true)
                .accountNonLocked(true)
                .emailVerified(true)
                .build();
        userB = userRepository.save(userB);
        authB = new UsernamePasswordAuthenticationToken(userB.getEmail(), null, List.of(new SimpleGrantedAuthority("ROLE_USER")));

        // Set default SecurityContext to authA
        SecurityContextHolder.getContext().setAuthentication(authA);
    }

    // ==========================================
    // DATA EXPORT TESTS
    // ==========================================

    @Test
    void test1_AuthenticatedUserCanExportOwnData() {
        ResponseEntity<UserDataExportDto> response = userController.exportUserData(authA);

        assertEquals(200, response.getStatusCode().value());
        assertEquals(MediaType.APPLICATION_JSON_VALUE, response.getHeaders().getFirst(HttpHeaders.CONTENT_TYPE));
        assertTrue(response.getHeaders().getFirst(HttpHeaders.CONTENT_DISPOSITION).contains("attachment; filename=\"vyqor-my-data-"));

        UserDataExportDto body = response.getBody();
        assertNotNull(body);
        assertEquals("1.0", body.getExportVersion());
        assertEquals("usera@example.com", body.getAccount().getEmail());
        assertEquals("User", body.getAccount().getFirstName());
        assertEquals("Alpha", body.getAccount().getLastName());
    }

    @Test
    void test2_UserACannotReceiveUserBDataInExport() {
        // Dataset owned by User B
        Dataset datasetB = Dataset.builder()
                .user(userB)
                .filename("user_b_private.csv")
                .originalFilename("user_b_private.csv")
                .fileSize(1024L)
                .rowCount(10)
                .columnCount(2)
                .storagePath("/tmp/user_b_private.csv")
                .build();
        datasetRepository.save(datasetB);

        UserDataExportDto export = userService.exportUserData("usera@example.com");

        assertEquals(0, export.getDatasets().size());
        assertEquals("usera@example.com", export.getAccount().getEmail());
    }

    @Test
    void test3_ExportExcludesSensitiveCredentialsAndTokens() {
        // Create sensitive tokens for User A
        RefreshToken rt = RefreshToken.builder().user(userA).token("secret-refresh-token").expiryDate(LocalDateTime.now().plusDays(7)).build();
        refreshTokenRepository.save(rt);

        PasswordResetToken prt = PasswordResetToken.builder().user(userA).token("123456").expiryDate(LocalDateTime.now().plusMinutes(10)).used(false).build();
        passwordResetTokenRepository.save(prt);

        EmailVerificationToken evt = EmailVerificationToken.builder().user(userA).token("654321").expiryDate(LocalDateTime.now().plusMinutes(10)).verified(false).build();
        emailVerificationTokenRepository.save(evt);

        PasswordChangeToken pct = PasswordChangeToken.builder().user(userA).token("112233").newPasswordHash("candidateHash").expiryDate(LocalDateTime.now().plusMinutes(10)).used(false).build();
        passwordChangeTokenRepository.save(pct);

        UserDataExportDto export = userService.exportUserData("usera@example.com");
        String exportJson = export.toString();

        assertFalse(exportJson.contains("SecretHash123!"));
        assertFalse(exportJson.contains("secret-refresh-token"));
        assertFalse(exportJson.contains("123456"));
        assertFalse(exportJson.contains("654321"));
        assertFalse(exportJson.contains("112233"));
        assertFalse(exportJson.contains("candidateHash"));
    }

    @Test
    void test4_UserWithNoAnalyticalDataCanExportAccountInfo() {
        UserDataExportDto export = userService.exportUserData("usera@example.com");

        assertNotNull(export);
        assertEquals("1.0", export.getExportVersion());
        assertEquals("usera@example.com", export.getAccount().getEmail());
        assertTrue(export.getDatasets().isEmpty());
        assertTrue(export.getAnalysisResults().isEmpty());
        assertTrue(export.getInsights().isEmpty());
        assertTrue(export.getPredictions().isEmpty());
        assertTrue(export.getNotifications().isEmpty());
    }

    // ==========================================
    // DATASET DELETION TESTS
    // ==========================================

    @Test
    void test5_AuthenticatedUserCanDeleteOwnDataset() {
        Dataset ds = datasetRepository.save(Dataset.builder()
                .user(userA)
                .filename("test_a.csv")
                .originalFilename("test_a.csv")
                .fileSize(100L)
                .rowCount(5)
                .columnCount(2)
                .storagePath("uploads/test_a.csv")
                .build());

        ApiResponse response = datasetController.deleteDataset(authA, ds.getId());
        assertTrue(response.isSuccess());
        assertEquals("Dataset deleted successfully", response.getMessage());

        assertFalse(datasetRepository.existsById(ds.getId()));
    }

    @Test
    void test6_IDORProtectionUserACannotDeleteUserBDataset() {
        Dataset dsB = datasetRepository.save(Dataset.builder()
                .user(userB)
                .filename("test_b.csv")
                .originalFilename("test_b.csv")
                .fileSize(100L)
                .rowCount(5)
                .columnCount(2)
                .storagePath("uploads/test_b.csv")
                .build());

        final Long targetDatasetId = dsB.getId();
        assertThrows(ResourceNotFoundException.class, () -> datasetController.deleteDataset(authA, targetDatasetId));

        // Verify User B's dataset is STILL intact in database
        assertTrue(datasetRepository.existsById(targetDatasetId));
    }

    @Test
    void test7_DatasetDeletionCascadesAndRemovesDerivedDataAndPhysicalFile() throws Exception {
        // Create temporary physical CSV file
        Path tempFile = Files.createTempFile("vyqor_test_", ".csv");
        Files.writeString(tempFile, "x,y\n1,2\n3,4");

        Dataset ds = datasetRepository.save(Dataset.builder()
                .user(userA)
                .filename("temp_dataset.csv")
                .originalFilename("temp_dataset.csv")
                .fileSize(Files.size(tempFile))
                .rowCount(2)
                .columnCount(2)
                .storagePath(tempFile.toAbsolutePath().toString())
                .build());

        // Add Column
        DatasetColumn col = DatasetColumn.builder().dataset(ds).columnName("x").dataType("NUMERIC").missingCount(0).build();
        ds.setColumns(new java.util.ArrayList<>(List.of(col)));
        datasetColumnRepository.save(col);

        // Add Analysis Result
        AnalysisResult ar = AnalysisResult.builder().dataset(ds).user(userA).totalRows(2).totalColumns(2).build();
        ar = analysisResultRepository.save(ar);

        // Add Insight
        Insight in = Insight.builder().dataset(ds).user(userA).analysisResult(ar).title("Sample Insight").summary("Summary").build();
        insightRepository.save(in);

        // Add Prediction
        Prediction pr = Prediction.builder().dataset(ds).user(userA).analysisResult(ar).targetColumn("y").predictorColumn("x").modelType("LINEAR").build();
        predictionRepository.save(pr);

        // Perform Deletion
        datasetService.deleteDataset(ds.getId(), userA);

        // Assertions
        assertFalse(datasetRepository.existsById(ds.getId()));
        assertTrue(insightRepository.findByDatasetOrderByCreatedAtDesc(ds).isEmpty());
        assertTrue(predictionRepository.findByDatasetOrderByCreatedAtDesc(ds).isEmpty());
        assertTrue(analysisResultRepository.findByDatasetOrderByCreatedAtDesc(ds).isEmpty());
        assertFalse(Files.exists(tempFile)); // Physical CSV file removed from disk
    }

    @Test
    void test8_DeletingDatasetWithMissingPhysicalFileDoesNotCrash() {
        final Dataset ds = datasetRepository.save(Dataset.builder()
                .user(userA)
                .filename("non_existent.csv")
                .originalFilename("non_existent.csv")
                .fileSize(100L)
                .rowCount(5)
                .columnCount(2)
                .storagePath("/tmp/non_existent_file_vyqor_999.csv")
                .build());

        assertDoesNotThrow(() -> datasetService.deleteDataset(ds.getId(), userA));
        assertFalse(datasetRepository.existsById(ds.getId()));
    }

    @Test
    void test9_DeletingNonexistentDatasetReturnsNotFound() {
        assertThrows(ResourceNotFoundException.class, () -> datasetController.deleteDataset(authA, 999999L));
    }

    @Test
    void test10_DeletingOneDatasetDoesNotAffectOtherDatasetsOrAccount() {
        Dataset ds1 = Dataset.builder().user(userA).filename("ds1.csv").originalFilename("ds1.csv").fileSize(10L).rowCount(1).columnCount(1).storagePath("/tmp/ds1.csv").build();
        Dataset ds2 = Dataset.builder().user(userA).filename("ds2.csv").originalFilename("ds2.csv").fileSize(10L).rowCount(1).columnCount(1).storagePath("/tmp/ds2.csv").build();
        ds1 = datasetRepository.save(ds1);
        ds2 = datasetRepository.save(ds2);

        datasetService.deleteDataset(ds1.getId(), userA);

        assertFalse(datasetRepository.existsById(ds1.getId()));
        assertTrue(datasetRepository.existsById(ds2.getId()));
        assertTrue(userRepository.existsById(userA.getId()));
    }
}
