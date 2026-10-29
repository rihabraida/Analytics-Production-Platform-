"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UpdateReagentEntryDto = void 0;
const mapped_types_1 = require("@nestjs/mapped-types");
const create_reagent_entry_dto_1 = require("./create-reagent-entry.dto");
class UpdateReagentEntryDto extends (0, mapped_types_1.PartialType)(create_reagent_entry_dto_1.CreateReagentEntryDto) {
}
exports.UpdateReagentEntryDto = UpdateReagentEntryDto;
//# sourceMappingURL=update-reagent-entry.dto.js.map