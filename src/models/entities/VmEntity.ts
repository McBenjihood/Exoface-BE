import {Column, Entity, JoinColumn, ManyToOne, PrimaryColumn} from "typeorm";
import type { Relation } from "typeorm";
import UserEntity from "@/models/entities/UserEntity.js";
import ModuleEntity from "@/models/entities/ModuleEntity.js";

@Entity({ name: "Vm" })
export default class VmEntity {
    @PrimaryColumn({ type: "varchar", length: 36, name: "uuid" })
    uuid!: string;

    @Column({ type: "varchar", length: 50, name: "name", nullable: true })
    name!: string;

    @Column({ type: "int", name: "userId" })
    userId!: number;

    @Column({ type: "int", name: "moduleId" })
    moduleId!: number;

    @Column({ type: "int", name: "diskSize" })
    diskSize!: number;

    @ManyToOne(() => UserEntity, (user) => user.vms, { onDelete: "CASCADE" })
    @JoinColumn({ name: "userId" })
    user!: Relation<UserEntity>;

    @ManyToOne(() => ModuleEntity, (modules) => modules.vms, { onDelete: "CASCADE" })
    @JoinColumn({ name: "moduleId" })
    modules!: Relation<ModuleEntity>;
}