import { Router, type Request, type Response } from 'express'
import multer from 'multer'
import path from 'path'
import fs from 'fs'
import { fileURLToPath } from 'url'
import { importTemperatureCsv } from '../services/importService.js'
import { getDailyAvgDiffs } from '../services/analysisService.js'
import type { ApiResponse, DailyAvgDiff, ImportResult } from '../types/index.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const uploadDir = path.join(__dirname, '..', '..', 'uploads')
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true })
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir)
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9)
    cb(null, uniqueSuffix + path.extname(file.originalname))
  }
})

const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'text/csv' || path.extname(file.originalname).toLowerCase() === '.csv') {
      cb(null, true)
    } else {
      cb(new Error('只允许 CSV 文件'))
    }
  },
  limits: {
    fileSize: 5 * 1024 * 1024
  }
})

const router = Router()

router.get('/', async (req: Request, res: Response<ApiResponse<DailyAvgDiff[]>>) => {
  try {
    const { binNumbers, startDate, endDate } = req.query

    let parsedBinNumbers: string[] | undefined
    if (binNumbers) {
      if (Array.isArray(binNumbers)) {
        parsedBinNumbers = binNumbers as string[]
      } else if (typeof binNumbers === 'string') {
        parsedBinNumbers = binNumbers.split(',').filter(Boolean)
      }
    }

    const result = await getDailyAvgDiffs(
      parsedBinNumbers,
      startDate as string | undefined,
      endDate as string | undefined
    )

    res.json({ success: true, data: result })
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to get temperatures',
    })
  }
})

router.post('/import', (req: Request, res: Response<ApiResponse<ImportResult>>) => {
  upload.single('file')(req, res, async (err) => {
    if (err) {
      return res.status(400).json({
        success: false,
        error: err.message,
      })
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: '请选择要上传的 CSV 文件',
      })
    }

    try {
      const result = await importTemperatureCsv(req.file.path)
      res.json({ success: result.success, data: result })
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : '导入失败',
      })
    }
  })
})

export default router
