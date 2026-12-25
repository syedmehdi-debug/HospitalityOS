export interface ParsedField {
  name: string;
  type: string;
  isOptional: boolean;
  isList: boolean;
  isId: boolean;
  isUnique: boolean;
  isEncrypted: boolean;
  isRelation: boolean;
  defaultValue: string | null;
  attributes: string;
}

export interface ParsedModel {
  name: string;
  module: string;
  fields: ParsedField[];
  indexes: string[];
  uniques: string[];
  relationCount: number;
  lineStart: number;
}

export interface ParsedEnum {
  name: string;
  values: string[];
  module: string;
}

export interface BlueprintSummary {
  stats: {
    modelCount: number;
    enumCount: number;
    fieldCount: number;
    indexCount: number;
    uniqueCount: number;
    relationCount: number;
    encryptedFieldCount: number;
    moduleCount: number;
    targetSeedRecords: number;
  };
  modules: {
    name: string;
    modelCount: number;
    models: string[];
  }[];
  models: ParsedModel[];
  enums: ParsedEnum[];
}

export interface BlueprintFiles {
  schemaPrisma: string;
  folderStructure: string;
  architectureMd: string;
  envExample: string;
}

export interface AuthUser {
  email: string;
  fullName: string;
  role: 'SUPER_ADMIN';
  source: 'env' | 'claimed';
}

export interface AuthStatus {
  configured: boolean;
  mode: 'login' | 'bootstrap';
  emailHint: string;
  passwordManagedByEnv: boolean;
}

export interface AuditEntry {
  id: string;
  action: string;
  actor: string;
  detail: string;
  ip: string;
  timestamp: string;
}
