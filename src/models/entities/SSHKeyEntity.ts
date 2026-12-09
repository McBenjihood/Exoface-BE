import {Entity, PrimaryGeneratedColumn, Column, OneToOne, JoinColumn} from "typeorm";
import UserEntity  from "@/models/entities/UserEntity.js";

@Entity("SSHKeys")
export class SshKeyEntity {
    @PrimaryGeneratedColumn({ name: "sshkeyId", type: "int" })
    sshkeyId!: number;

    @Column({ name: "userId", type: "int", unsigned: true, unique: true })
    userId!: number;

    @OneToOne(() => UserEntity, (user) => user.sshKey, {
        onDelete: "CASCADE",
    })
    @JoinColumn({ name: "userId", referencedColumnName: "userId" })
    user!: UserEntity;

    @Column({ name: "name", type: "varchar", length: 50 })
    name!: string;

    @Column({ name: "publickey", type: "text" })
    publickey!: string;

    @Column({ name: "privatekey", type: "text" })
    privatekey!: string;

    @Column({ type: "int", unsigned: true, default: () => "(UNIX_TIMESTAMP())" })
    expiredAt!: number;
}