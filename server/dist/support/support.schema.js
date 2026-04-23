"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DraftSchema = exports.RequestSchema = exports.ProviderSchema = void 0;
const zod_1 = __importDefault(require("zod"));
exports.ProviderSchema = zod_1.default.enum(["openai", "gemini"]);
exports.RequestSchema = zod_1.default.object({
    provider: exports.ProviderSchema,
    text: zod_1.default.string().min(1),
});
exports.DraftSchema = zod_1.default.object({
    reply: zod_1.default.string().min(1),
    sources: zod_1.default.array(zod_1.default.string().min(1)).max(3),
});
