package com.ticketing.booking.repository;

import com.ticketing.booking.domain.ShowSeat;
import jakarta.persistence.LockModeType;
import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ShowSeatRepository extends JpaRepository<ShowSeat, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT s FROM ShowSeat s
            WHERE s.show.id = :showId
              AND s.id IN :seatIds
            ORDER BY s.id ASC
            """)
    List<ShowSeat> findByShowIdAndIdInForUpdate(
            @Param("showId") Long showId,
            @Param("seatIds") List<Long> seatIds
    );

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
            UPDATE ShowSeat s
            SET s.status = :status
            WHERE s.id IN :seatIds
            """)
    int updateStatusByIds(
            @Param("seatIds") Collection<Long> seatIds,
            @Param("status") String status
    );

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
            UPDATE ShowSeat s
            SET s.status = 'AVAILABLE'
            WHERE s.id IN :seatIds
            """)
    int releaseReservedSeatsByIds(@Param("seatIds") Collection<Long> seatIds);
}