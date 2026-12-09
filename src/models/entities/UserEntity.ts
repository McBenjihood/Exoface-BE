import {Entity, PrimaryGeneratedColumn, Column, OneToMany, OneToOne} from "typeorm";
import VmEntity from "@/models/entities/VmEntity.js";
import UserModuleEntity from "@/models/entities/UserModuleEntity.js";
import UserClassEntity from "@/models/entities/UserClassEntity.js";
import { SshKeyEntity } from "@/models/entities/SSHKeyEntity.js";


@Entity({ name: "User" })
export default class UserEntity {
    constructor(name: string, surname: string, email: string, password: string, role: string) {
        this.name = name;
        this.surname = surname;
        this.email = email;
        this.password = password;
        this.role = role
    }
    @PrimaryGeneratedColumn({ name: "userId" })
    userId!: number;

    @Column({ type: "varchar", length: 50 })
    name!: string;

    @Column({ type: "varchar", length: 50 })
    surname!: string;

    @Column({ type: "varchar", length: 100, unique: true })
    email!: string;

    @Column({ type: "varchar", length: 255 })
    password!: string;

    @Column({ type: "varchar",length: 50 })
    role!: string;

    @OneToMany(() => VmEntity, (vm) => vm.user)
    vms!: VmEntity[];

    @OneToMany(() => UserModuleEntity, (um) => um.user)
    userModules!: UserModuleEntity[];

    @OneToMany(() => UserClassEntity, (uc) => uc.user)
    userClasses!: UserClassEntity[];

    @OneToOne(() => SshKeyEntity, (sshKey) => sshKey.user)
    sshKey?: SshKeyEntity;
}