import express from "express";
import {
  requestBorrow,
  approveBorrowRequest,
  requestReturn,
  approveReturnRequest,
  getReturnRequestsForLibrarian,
  getBorrowRequestsForLibrarian,
 
  denyBorrowRequest,
  getMyBooks,
  getMyRequests,
} from "../controllers/requestController.js";
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post("/borrow", protect, authorize(["student"]), requestBorrow);
router.post("/return",protect, authorize(["student"]), requestReturn);
router.get("/status", protect, authorize(["student"]), getMyRequests);
router.get("/mybooks",protect,authorize(["student"]),getMyBooks);

router.get("/getborrow", protect, authorize(["librarian"]), getBorrowRequestsForLibrarian );
router.get("/getreturn", protect, authorize(["librarian"]), getReturnRequestsForLibrarian);

router.post("/approve-borrow", protect, authorize(["librarian"]), approveBorrowRequest);
router.post("/approve-return", protect, authorize(["librarian"]), approveReturnRequest);
router.post("/deny-borrow", protect, authorize(["librarian"]), denyBorrowRequest  );

export default router;
