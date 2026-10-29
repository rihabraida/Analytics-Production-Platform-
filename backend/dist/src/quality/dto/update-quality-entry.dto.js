"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UpdateQualityEntryDto = void 0;
const mapped_types_1 = require("@nestjs/mapped-types");
const create_quality_entry_dto_1 = require("./create-quality-entry.dto");
class UpdateQualityEntryDto extends (0, mapped_types_1.PartialType)(create_quality_entry_dto_1.CreateQualityEntryDto) {
}
exports.UpdateQualityEntryDto = UpdateQualityEntryDto;
//# sourceMappingURL=update-quality-entry.dto.js.map