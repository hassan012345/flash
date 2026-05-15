import { Router } from 'express';
import { body } from 'express-validator';
import { FlashSaleController } from '../controllers/FlashSaleController';

const router = Router();

// Product Management
router.get('/', FlashSaleController.listProducts);
router.get('/:id', FlashSaleController.getStatus);

router.post('/', [
  body('name').isString().notEmpty(),
  body('price').isNumeric(),
  body('stock').isInt({ min: 1 })
], FlashSaleController.createProduct);

// Sale Operations
router.post('/reserve', [
  body('productId').isString().notEmpty(),
  body('userId').isString().notEmpty(),
  body('quantity').isInt({ min: 1 })
], FlashSaleController.reserve);

router.post('/checkout', [
  body('productId').isString().notEmpty(),
  body('userId').isString().notEmpty()
], FlashSaleController.checkout);

router.post('/cancel', [
  body('productId').isString().notEmpty(),
  body('userId').isString().notEmpty()
], FlashSaleController.cancel);

export default router;