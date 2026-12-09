import {AppDataSource} from "@/models/datasource.js";
import UserEntity from "@/models/entities/UserEntity.js";
import {SshKeyEntity} from "@/models/entities/SSHKeyEntity.js";
import {exoscaleClient} from "@/services/VmService.js";

export async function registerUserSshKey(user: UserEntity): Promise<void> {
    const sshKeyRepository = AppDataSource.getRepository(SshKeyEntity);
    const sshKey = await sshKeyRepository.findOneBy({ userId: user.userId });
    if (!sshKey || !sshKey.publickey || sshKey.publickey.trim().length === 0) {
        throw new Error(`Kein gültiger SSH-Public-Key`);
    }
    try {
        await exoscaleClient.registerSSHKey({
            name: sshKey.name,
            publicKey: sshKey.publickey.trim()
        });
    } catch (error: any) {
        throw new Error(error.message);
    }
}
