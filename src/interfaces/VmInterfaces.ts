import type {Template} from "@exoscale/sdk";

export interface CreateVmParams {
    targetUserId: number;
    targetModuleId: number;
    name: string;
    templateId: string;
    instanceTypeId: string;
    diskSize?: number;
}
export interface InstanceType {
    id: string;
    family: string;
    size: string;
    cpus: number;
    memory: number;
    authorized?: boolean;
}
export interface VmTemplate {
    id: string;
    name: string;
    family?: string;
    description?: string;
    defaultUser?: string;
    size?: number;
}
export interface GetVmsQuery {
    classId?: string;
    moduleId?: string;
}
export interface InstanceTypeInfo {
    id?: string;
    family?: string;
    size?: string;
    cpus?: number;
    memory?: number;
}

export interface TemplateInfo {
    id?: string;
    name?: string;
    family?: string;
    description?: string;
}
export interface VmSummary {
    uuid: string;
    name: string;
    state: string;
    publicIp?: string | null;
    diskSize: number;
    instanceType: InstanceTypeInfo;
    template: TemplateInfo;
    student: {
        userId: number;
        name: string;
        surname: string;
        email: string;
    };
    module?: {
        moduleId: number;
        shortcut: string;
        description: string;
    } | null;
}