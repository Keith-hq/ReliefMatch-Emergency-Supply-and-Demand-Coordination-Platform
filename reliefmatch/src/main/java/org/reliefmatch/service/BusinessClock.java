package org.reliefmatch.service;

import jakarta.enterprise.context.ApplicationScoped;
import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneId;

@ApplicationScoped
public class BusinessClock {
    public static final ZoneId ZONE = ZoneId.of("Asia/Shanghai");
    private final Clock clock;
    public BusinessClock() { this(Clock.systemUTC()); }
    public BusinessClock(Clock clock) { this.clock=clock; }
    public LocalDate today() {
        String fixed=System.getenv("BUSINESS_DATE");
        if(fixed!=null&&!fixed.isBlank())return LocalDate.parse(fixed.trim());
        return LocalDate.now(clock.withZone(ZONE));
    }
    public Clock clock() { return clock; }
}
