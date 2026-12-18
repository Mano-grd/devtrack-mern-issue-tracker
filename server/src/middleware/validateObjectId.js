import mongoose from 'mongoose';

export default function validateObjectId(req, res, next) {
  const { id } = req.params;
  if (!id || !mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({
      success: false,
      error: 'Invalid issue identifier format',
    });
  }
  return next();
}
