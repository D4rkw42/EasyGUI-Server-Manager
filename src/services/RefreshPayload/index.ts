// Definições do serviço "RefreshPayload"

import sqlite3db from "@database/db/sqlite3/db.js"

import { SQLite3ProductSearchRepository, SQLite3ProductManagementRepository } from "@repository/implementations/sqlite3/ProductImpls.js"
import { SQLite3LicenseSearchRepository } from "@repository/implementations/sqlite3/LicenseImpls.js"
import { SQLite3PayloadSearchRepository, SQLite3PayloadManagementRepository } from "@repository/implementations/sqlite3/PayloadImpls.js"

import RefreshPayloadService from "@services/RefreshPayload/RefreshPayloadService.js"
import RefreshPayloadController from "@services/RefreshPayload/RefreshPayloadController.js"
import TransactionManager from "@database/TransactionManager.js"

let sqlite3ProductSearchRepository = new SQLite3ProductSearchRepository()
let sqlite3ProductManagementRepository = new SQLite3ProductManagementRepository()
let sqlite3LicenseSearchRepository = new SQLite3LicenseSearchRepository()
let sqlite3PayloadSearchRepository = new SQLite3PayloadSearchRepository()
let sqlite3PayloadManagementRepository = new SQLite3PayloadManagementRepository()

let sqlite3TransactionManager = new TransactionManager(sqlite3db.Transaction)

let refreshPayloadService = new RefreshPayloadService(
    sqlite3LicenseSearchRepository,
    sqlite3PayloadSearchRepository,
    sqlite3ProductSearchRepository,
    sqlite3PayloadManagementRepository,
    sqlite3ProductManagementRepository,
    sqlite3TransactionManager
)

let refreshPayloadController = new RefreshPayloadController(refreshPayloadService)

export default refreshPayloadController
