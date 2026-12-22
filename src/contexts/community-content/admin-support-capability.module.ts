import { Module } from '@nestjs/common';
import { AdminSupportController, AdminSupportService } from '../../modules/admin-support/public.js';
import { MediaStorageCapabilityModule } from '../integrations/media-storage-capability.module.js';

@Module({
    imports: [MediaStorageCapabilityModule],
    controllers: [AdminSupportController],
    providers: [AdminSupportService],
    exports: [],
})
export class AdminSupportCapabilityModule {}
