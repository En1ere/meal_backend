import { Module } from '@nestjs/common';
import {
    AdminMediaStorageController,
    MediaStorageController,
    MediaStorageService,
} from '../../modules/media-storage/public.js';
import { MediaObjectStoreCapabilityModule } from './media-object-store-capability.module.js';
import { MalwareScannerProviderCapabilityModule } from './malware-scanner-provider-capability.module.js';

@Module({
    imports: [MediaObjectStoreCapabilityModule, MalwareScannerProviderCapabilityModule],
    controllers: [MediaStorageController, AdminMediaStorageController],
    providers: [MediaStorageService],
    exports: [MediaStorageService],
})
export class MediaStorageCapabilityModule {}
