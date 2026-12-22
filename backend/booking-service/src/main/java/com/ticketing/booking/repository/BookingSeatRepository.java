package com.ticketing.booking.repository;
import com.ticketing.booking.domain.BookingSeat;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import java.util.List;
public interface BookingSeatRepository extends JpaRepository<BookingSeat, Long> {
    List<BookingSeat> findByBookingId(Long bookingId);
    @Modifying
    @Query("UPDATE BookingSeat bs SET bs.active = FALSE WHERE bs.booking.id = :bookingId AND bs.active = TRUE")
    int deactivateByBookingId(@Param("bookingId") Long bookingId);
}
