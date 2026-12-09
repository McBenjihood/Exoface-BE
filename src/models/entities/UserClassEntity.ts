import {Entity, JoinColumn, ManyToOne, PrimaryColumn} from "typeorm";
import type { Relation } from "typeorm";
import UserEntity from "@/models/entities/UserEntity.js";
import ClassEntity from "@/models/entities/ClassEntity.js";

@Entity({name: "UserClass"})
export default class UserClassEntity {
    @PrimaryColumn({type: "int", name: "userId" })
    userId!: number;

    @PrimaryColumn({type: "int", name: "classId" })
    classId!: number;


    @ManyToOne(() => UserEntity, (user) => user.userClasses, { onDelete: "CASCADE" })
    @JoinColumn({ name: "userId" })
    user!: Relation<UserEntity>;

    @ManyToOne(() => ClassEntity, (cls) => cls.classUsers, { onDelete: "CASCADE" })
    @JoinColumn({ name: "classId" })
    class!: Relation<ClassEntity>;
}