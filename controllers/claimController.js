import Claim from '../models/Claim.js';
import Item from '../models/Item.js';
import { AppError } from '../utils/AppError.js';
import { setClaimStatus } from '../utils/claimStatus.js';

export async function createClaim(req, res, next) {
  try {
    const item = await Item.findById(req.params.id);
    if (!item) {
      throw new AppError(404, 'Item not found', 'NOT_FOUND');
    }
    if (item.owner.toString() === req.user._id.toString()) {
      throw new AppError(400, 'You cannot claim your own item', 'OWN_ITEM');
    }
    if (item.status === 'resolved') {
      throw new AppError(409, 'This item has already been resolved', 'ITEM_RESOLVED');
    }

    const existing = await Claim.exists({ item: item._id, claimant: req.user._id });
    if (existing) {
      throw new AppError(409, 'You have already claimed this item', 'DUPLICATE_CLAIM');
    }

    const claim = await Claim.create({
      item: item._id,
      claimant: req.user._id,
      message: req.body.message
    });
    await claim.populate('claimant', 'name email');

    res.status(201).json({ success: true, data: { claim } });
  } catch (error) {
    if (error.code === 11000) {
      return next(new AppError(409, 'You have already claimed this item', 'DUPLICATE_CLAIM'));
    }
    next(error);
  }
}

export async function getMyClaims(req, res, next) {
  try {
    const claims = await Claim.find({ claimant: req.user._id })
      .sort({ createdAt: -1 })
      .populate('item', 'title type category status location date');
    res.status(200).json({ success: true, data: { claims } });
  } catch (error) {
    next(error);
  }
}

export async function getClaimsForItem(req, res, next) {
  try {
    const item = await Item.findById(req.params.id);
    if (!item) {
      throw new AppError(404, 'Item not found', 'NOT_FOUND');
    }
    if (item.owner.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      throw new AppError(403, 'Only the item owner can see its claims', 'FORBIDDEN');
    }

    const claims = await Claim.find({ item: item._id })
      .sort({ createdAt: -1 })
      .populate('claimant', 'name email');
    res.status(200).json({ success: true, data: { claims } });
  } catch (error) {
    next(error);
  }
}

export async function updateClaimStatus(req, res, next) {
  try {
    const claim = await Claim.findById(req.params.id).populate('item');
    if (!claim) {
      throw new AppError(404, 'Claim not found', 'NOT_FOUND');
    }
    if (
      claim.item.owner.toString() !== req.user._id.toString() &&
      req.user.role !== 'admin'
    ) {
      throw new AppError(403, 'Only the item owner can decide on this claim', 'FORBIDDEN');
    }

    const result = await setClaimStatus(claim._id, req.body.status);
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}
