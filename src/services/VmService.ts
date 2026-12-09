import { AppDataSource } from "@/models/datasource.js";
import VmEntity from "@/models/entities/VmEntity.js";
import UserEntity from "@/models/entities/UserEntity.js";
import {ENDPOINTS, ExoscaleClient, type TemplateRef} from "@exoscale/sdk";
import type {CreateVmParams, VmTemplate, InstanceType, GetVmsQuery, VmSummary} from "@/interfaces/VmInterfaces.js";
import {ServiceError} from "@/errors/ServiceError.js";
import {type FindOptionsWhere, In} from "typeorm";
import UserClassEntity from "@/models/entities/UserClassEntity.js";
import ModuleEntity from "@/models/entities/ModuleEntity.js";
import UserModuleEntity from "@/models/entities/UserModuleEntity.js";
import ClassModuleEntity from "@/models/entities/ClassModuleEntity.js";

const TARGET_ZONE = process.env.EXOSCALE_ZONE || "ch-dk-2";

export const exoscaleClient = new ExoscaleClient({
    endpoint: process.env.EXOSCALE_API_URL || ENDPOINTS["ch-dk-2"]
});

export async function createVm({
                                   targetUserId,
                                   targetModuleId,
                                   name,
                                   templateId,
                                   instanceTypeId,
                                   diskSize = 10
                               }: CreateVmParams): Promise<VmEntity> {
    const userRepository = AppDataSource.getRepository(UserEntity);
    const vmRepository = AppDataSource.getRepository(VmEntity);
    const moduleRepository = AppDataSource.getRepository(ModuleEntity);
    const classModuleRepository = AppDataSource.getRepository(ClassModuleEntity);
    const userClassRepository = AppDataSource.getRepository(UserClassEntity);

    const targetUser = await userRepository.findOneBy({ userId: targetUserId });
    if (!targetUser) {
        throw new ServiceError(404, `Empfänger-Benutzer mit ID ${targetUserId} existiert nicht.`);
    }

    const module = await moduleRepository.findOneBy({ moduleId: targetModuleId });
    if (!module) {
        throw new ServiceError(404, `Modul mit ID ${targetModuleId} existiert nicht.`);
    }

    const studentClasses = await userClassRepository.findBy({ userId: targetUser.userId });
    const studentClassIds = studentClasses.map((uc) => uc.classId);

    if (studentClassIds.length === 0) {
        throw new ServiceError(
            400,
            `Der Schüler '${targetUser.name} ${targetUser.surname}' ist keiner Klasse zugewiesen.`
        );
    }

    const isClassAssignedToModule = await classModuleRepository.existsBy({
        classId: In(studentClassIds),
        moduleId: targetModuleId
    });

    if (!isClassAssignedToModule) {
        throw new ServiceError(
            400,
            `Die Klasse des Schülers '${targetUser.name} ${targetUser.surname}' ist dem Modul '${module.shortcut || targetModuleId}' nicht zugewiesen.`
        );
    }

    const existingVm = await vmRepository.findOneBy({
        userId: targetUser.userId,
        name: name
    });

    if (existingVm) {
        throw new ServiceError(409, `Der Empfänger besitzt bereits eine VM mit dem Namen '${name}'.`);
    }

    let op;
    try {
        op = await exoscaleClient.createInstance({
            name,
            template: { id: templateId },
            instanceType: { id: instanceTypeId },
            diskSize,
            autoStart: false
        });
    } catch (error: any) {
        console.error("Exoscale SDK error creating instance:", error);
        throw new ServiceError(502, "Fehler bei der Bereitstellung der VM beim Cloud-Provider.");
    }

    const instanceUuid = op.reference?.id || op.id;

    if (!instanceUuid) {
        console.error("Unexpected response from Exoscale SDK:", op);
        throw new ServiceError(502, "Ungültige Antwort vom Cloud-Provider erhalten.");
    }

    const newVm = vmRepository.create({
        uuid: instanceUuid,
        name: name,
        diskSize: diskSize,
        userId: targetUser.userId,
        moduleId: targetModuleId,
    });

    return await vmRepository.save(newVm);
}

export async function getInstanceTypes(): Promise<InstanceType[]> {
    try {
        const response = await exoscaleClient.listInstanceTypes();
        const rawTypes = response.instanceTypes || [];

        return rawTypes
            .filter((type: any) =>
                type.authorized === true &&
                Array.isArray(type.zones) &&
                type.zones.includes(TARGET_ZONE))
            .map((type: any) => ({
                id: type.id,
                family: type.family,
                size: type.size,
                cpus: type.cpus,
                memory: type.memory
            }));

    } catch (error: any) {
        console.error("Exoscale error fetching instance types:", error);
        throw new ServiceError(502, "Cloud-Provider ist derzeit nicht erreichbar.");
    }
}

export async function getTemplates(): Promise<VmTemplate[]> {
    try {
        const response = await exoscaleClient.listTemplates({ visibility: "public" });
        const rawTemplates = response.templates || [];

        return rawTemplates.map((t: any) => ({
            id: t.id,
            name: t.name,
            family: t.family,
            description: t.description,
            defaultUser: t["default-user"],
            size: t.size
        }));
    } catch (error: any) {
        console.error("Exoscale network error fetching templates:", error);
        throw new ServiceError(502, "Cloud-Provider ist derzeit nicht erreichbar.");
    }

}

export async function getVms(user: UserEntity, query: GetVmsQuery): Promise<VmSummary[]> {
    const vmRepository = AppDataSource.getRepository(VmEntity);
    const userClassRepository = AppDataSource.getRepository(UserClassEntity);
    const classIdFilter = query.classId ? parseInt(query.classId, 10) : undefined;
    const moduleIdFilter = query.moduleId ? parseInt(query.moduleId, 10) : undefined;

    let targetUserIds: number[] | null = null;

    if (user.role === "student") {
        targetUserIds = [user.userId];
    } else if (user.role === "teacher") {
        const teacherClasses = await userClassRepository.find({
            where: { userId: user.userId }
        });
        const teacherClassIds = teacherClasses.map((uc) => uc.classId);

        if (teacherClassIds.length === 0) {
            return [];
        }

        let activeClassIds = teacherClassIds;
        if (classIdFilter) {
            if (!teacherClassIds.includes(classIdFilter)) {
                throw new ServiceError(403, "Zugriff verweigert: Fehlende Berechtigungen.");
            }
            activeClassIds = [classIdFilter];
        }

        const studentEnrollments = await userClassRepository.find({
            where: { classId: In(activeClassIds) }
        });
        targetUserIds = studentEnrollments.map((se) => se.userId);

        if (targetUserIds.length === 0) {
            return [];
        }
    } else if (user.role === "admin") {
        if (classIdFilter) {
            const enrollments = await userClassRepository.find({
                where: { classId: classIdFilter }
            });
            targetUserIds = enrollments.map((e) => e.userId);
            if (targetUserIds.length === 0) return [];
        }
    }

    const where: FindOptionsWhere<VmEntity> = {};

    if (targetUserIds !== null) {
        where.userId = In(targetUserIds);
    }
    if (moduleIdFilter) {
        where.moduleId = moduleIdFilter;
    }

    const dbVms = await vmRepository.find({
        where,
        relations: {
            user: true,
            modules: true
        }
    });

    if (dbVms.length === 0) {
        return [];
    }

    const [exoInstancesRes, availableTypes, availableTemplates] = await Promise.all([
        exoscaleClient.listInstances().catch(() => ({ instances: [] })),
        getInstanceTypes().catch(() => []),
        getTemplates().catch(() => [])
    ]);

    const exoscaleInstancesMap = new Map<string, any>();
    for (const inst of exoInstancesRes.instances || []) {
        if (inst.id) exoscaleInstancesMap.set(inst.id, inst);
    }

    const typeMap = new Map<string, any>();
    for (const t of availableTypes) {
        typeMap.set(t.id, t);
    }

    const templateMap = new Map<string, any>();
    for (const tmpl of availableTemplates) {
        templateMap.set(tmpl.id, tmpl);
    }

    return dbVms.map((vm): VmSummary => {
        const exoData = exoscaleInstancesMap.get(vm.uuid)

        const typeId = exoData?.instanceType?.id;
        const templateId = exoData?.template?.id;

        const richType = typeId ? typeMap.get(typeId) : undefined;
        const richTemplate = templateId ? templateMap.get(templateId) : undefined;

        return {
            uuid: vm.uuid,
            name: vm.name,
            state: exoData?.state || "unknown",
            publicIp: exoData?.publicIP || null,
            diskSize: vm.diskSize,
            instanceType: richType || {
                id: "unknown",
                family: "unknown",
                size: "unknown"
            },
            template: richTemplate || {
                id: "unknown",
                name: "unknown"
            },
            student: {
                userId: vm.user.userId,
                name: vm.user.name,
                surname: vm.user.surname,
                email: vm.user.email
            },
            module: vm.modules
                ? {
                    moduleId: vm.modules.moduleId,
                    shortcut: vm.modules.shortcut,
                    description: vm.modules.description
                }
                : null
        };
    });
}

export async function resetVm(id: string, diskSize: number, template: TemplateRef){
    return await exoscaleClient.resetInstance({
        ...(diskSize != null ? { diskSize } : {}),
        id,
        ...(template != null ? { template } : {}),

    })
}

export async function getAndAuthorizeVm(uuid: string, user: UserEntity): Promise<VmEntity> {
    const vm = await getVmByUuid(uuid);
    await authorizeVmAccess(user, vm);
    return vm;
}

export async function getVmByUuid(uuid: string): Promise<VmEntity> {
    const vmRepository = AppDataSource.getRepository(VmEntity);

    const vm = await vmRepository.findOne({
        where: { uuid },
        relations: { user: true }
    });

    if (!vm) {
        throw new ServiceError(404, "VM wurde nicht gefunden.");
    }

    return vm;
}

export async function authorizeVmAccess(user: UserEntity, vm: VmEntity): Promise<void> {
    const userClassRepository = AppDataSource.getRepository(UserClassEntity);
    const userModuleRepository = AppDataSource.getRepository(UserModuleEntity);

    if (vm.userId === user.userId) {
        return;
    }

    if (user.role === "admin") {
        return;
    }

    if (user.role === "teacher" && vm.user?.role === "student") {

        if (vm.moduleId) {
            const teachesModule = await userModuleRepository.existsBy({
                userId: user.userId,
                moduleId: vm.moduleId
            });
            if (teachesModule) {
                return;
            }
        }

        const teacherClasses = await userClassRepository.find({
            where: { userId: user.userId }
        });
        const teacherClassIds = teacherClasses.map((uc) => uc.classId);

        if (teacherClassIds.length > 0) {
            const sharesClass = await userClassRepository.existsBy({
                userId: vm.userId,
                classId: In(teacherClassIds)
            });

            if (sharesClass) {
                return;
            }
        }
    }

    throw new ServiceError(
        403,
        "Zugriff verweigert: Fehlende Berechtigungen."
    );
}

export async function startVm(uuid: string, user: UserEntity): Promise<void> {

    const vm = await getAndAuthorizeVm(uuid, user);

    try {
        await exoscaleClient.startInstance({ id: vm.uuid });
    } catch (error: any) {
        console.error("Exoscale error starting VM:", error);
        throw new ServiceError(502, "Fehler beim Starten der VM beim Cloud-Provider.");
    }
}

export async function stopVm(uuid: string, user: UserEntity): Promise<void> {

    const vm = await getAndAuthorizeVm(uuid, user);

    try {
        await exoscaleClient.stopInstance({ id: vm.uuid });
    } catch (error: any) {
        console.error("Exoscale error stopping VM:", error);
        throw new ServiceError(502, "Fehler beim Stoppen der VM beim Cloud-Provider.");
    }
}
export async function deleteVm(uuid: string, user: UserEntity): Promise<void>
{
    const vm = await getAndAuthorizeVm(uuid, user);
    try {
        await exoscaleClient.deleteInstance({ id: vm.uuid });
    } catch (error: any) {
        console.error("Exoscale error delete VM:", error);
        throw new ServiceError(502, "Fehler beim löschen der VM beim Cloud-Provider.");
    }
}