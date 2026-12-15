package com.jobauto.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "system_counters")
public class SystemCounter {

    @Id
    @Column(name = "counter_key", length = 80)
    private String counterKey;

    @Column(name = "counter_value", nullable = false)
    private long counterValue = 0L;

    public SystemCounter() {}

    public SystemCounter(String counterKey, long counterValue) {
        this.counterKey = counterKey;
        this.counterValue = counterValue;
    }

    public String getCounterKey() { return counterKey; }
    public void setCounterKey(String counterKey) { this.counterKey = counterKey; }
    public long getCounterValue() { return counterValue; }
    public void setCounterValue(long counterValue) { this.counterValue = counterValue; }
}
