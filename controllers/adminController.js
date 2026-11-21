import Item from '../models/Item.js';
import Claim from '../models/Claim.js';
import User from '../models/User.js';
import { CATEGORIES } from '../models/Item.js';
import { AppError } from '../utils/AppError.js';
import { deleteItem as deleteItemById, listItems } from './itemController.js';
import { setClaimStatus } from '../utils/claimStatus.js';

export const listAllItems = listItems;
export const deleteAnyItem = deleteItemById;

export async function updateItemStatus(req, res, next) {
  try {
    const item = await Item.findById(req.params.id);
    if (!item) {
      throw new AppError(404, 'Item not found', 'NOT_FOUND');
    }
    item.status = req.body.status;
    await item.save();
    res.status(200).json({ success: true, data: { item } });
  } catch (error) {
    next(error);
  }
}

export async function listAllClaims(req, res, next) {
  try {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 12;
    const filter = {};

    if (req.query.status) filter.status = req.query.status;
    if (req.query.item) filter.item = req.query.item;
    if (req.query.claimant) filter.claimant = req.query.claimant;

    const [claims, total] = await Promise.all([
      Claim.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate('claimant', 'name email')
        .populate('item', 'title type status owner'),
      Claim.countDocuments(filter)
    ]);

    res.status(200).json({
      success: true,
      data: { claims, pagination: { page, limit, total, pages: Math.ceil(total / limit) } }
    });
  } catch (error) {
    next(error);
  }
}

export async function overrideClaimStatus(req, res, next) {
  try {
    const result = await setClaimStatus(req.params.id, req.body.status);
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}

export async function listUsers(req, res, next) {
  try {
    const users = await User.find().sort({ createdAt: -1 });
    res.status(200).json({ success: true, data: { users } });
  } catch (error) {
    next(error);
  }
}

export async function updateUserRole(req, res, next) {
  try {
    if (req.params.id === req.user._id.toString()) {
      throw new AppError(400, 'You cannot change your own role', 'SELF_CHANGE');
    }
    const user = await User.findById(req.params.id);
    if (!user) {
      throw new AppError(404, 'User not found', 'NOT_FOUND');
    }
    user.role = req.body.role;
    await user.save();
    res.status(200).json({ success: true, data: { user } });
  } catch (error) {
    next(error);
  }
}

export async function deleteUser(req, res, next) {
  try {
    if (req.params.id === req.user._id.toString()) {
      throw new AppError(400, 'You cannot delete your own account', 'SELF_DELETE');
    }
    const user = await User.findById(req.params.id);
    if (!user) {
      throw new AppError(404, 'User not found', 'NOT_FOUND');
    }

    const items = await Item.find({ owner: user._id }).select('_id');
    const itemIds = items.map((item) => item._id);

    await Claim.deleteMany({ $or: [{ claimant: user._id }, { item: { $in: itemIds } }] });
    await Item.deleteMany({ owner: user._id });
    await user.deleteOne();

    res.status(200).json({ success: true, data: { message: 'User deleted' } });
  } catch (error) {
    next(error);
  }
}

export async function getStats(req, res, next) {
  try {
    const [lost, found, resolved, pendingClaims, totalUsers, byCategory] = await Promise.all([
      Item.countDocuments({ type: 'lost' }),
      Item.countDocuments({ type: 'found' }),
      Item.countDocuments({ status: 'resolved' }),
      Claim.countDocuments({ status: 'pending' }),
      User.countDocuments(),
      Item.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }])
    ]);

    const itemsPerCategory = Object.fromEntries(CATEGORIES.map((category) => [category, 0]));
    for (const row of byCategory) {
      itemsPerCategory[row._id] = row.count;
    }

    res.status(200).json({
      success: true,
      data: {
        totalItems: lost + found,
        lost,
        found,
        resolved,
        pendingClaims,
        totalUsers,
        itemsPerCategory
      }
    });
  } catch (error) {
    next(error);
  }
}
