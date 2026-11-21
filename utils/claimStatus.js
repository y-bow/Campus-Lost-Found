import Claim from '../models/Claim.js';
import Item from '../models/Item.js';
import { AppError } from './AppError.js';

export async function setClaimStatus(claimId, status) {
  const claim = await Claim.findById(claimId);
  if (!claim) {
    throw new AppError(404, 'Claim not found', 'NOT_FOUND');
  }

  const previousStatus = claim.status;
  claim.status = status;
  await claim.save();

  const item = await Item.findById(claim.item);
  if (!item) {
    throw new AppError(404, 'The item for this claim no longer exists', 'NOT_FOUND');
  }

  if (status === 'approved') {
    item.status = 'resolved';
    await Claim.updateMany(
      { item: item._id, _id: { $ne: claim._id }, status: 'pending' },
      { status: 'rejected' }
    );
  } else if (previousStatus === 'approved' && status === 'rejected') {
    const anotherApproved = await Claim.exists({ item: item._id, status: 'approved' });
    item.status = anotherApproved ? 'resolved' : 'open';
  }

  await item.save();
  return { claim, item };
}
