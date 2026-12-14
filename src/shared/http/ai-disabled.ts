import { ServiceUnavailableException } from '@nestjs/common';

export class AiTemporarilyDisabledException extends ServiceUnavailableException {
    readonly code = 'AI_TEMPORARILY_DISABLED';
}

export const aiTemporarilyDisabled = (): never => {
    throw new AiTemporarilyDisabledException();
};
