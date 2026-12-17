package org.reliefmatch.persistence;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name="organization")
public class OrganizationEntity {
    @Id private String id;
    @Column(nullable=false) private String name;
    @Column(nullable=false) private String type;
    @Column(nullable=false) private String region;

    protected OrganizationEntity() { }
    public String id(){return id;}
    public String name(){return name;}
    public String type(){return type;}
    public String region(){return region;}
}
