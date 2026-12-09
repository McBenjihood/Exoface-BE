import {Entity, JoinColumn, ManyToOne, PrimaryColumn} from "typeorm";
import type { Relation } from "typeorm";
import ModuleEntity from "@/models/entities/ModuleEntity.js";
import UserEntity from "@/models/entities/UserEntity.js";

@Entity({name: "UserModule"})
export default class UserModuleEntity {
    @PrimaryColumn({ type: "int", name: "moduleId" })
    moduleId!: number;

    @PrimaryColumn({ type: "int", name: "userId" })
    userId!: number;

    @ManyToOne(() => ModuleEntity, (module) => module.userModules, { onDelete: "CASCADE" })
    @JoinColumn({ name: "moduleId" })
    module!: Relation<ModuleEntity>;

    @ManyToOne(() => UserEntity, (user) => user.userModules, { onDelete: "CASCADE" })
    @JoinColumn({ name: "userId" })
    user!: Relation<UserEntity>;
}