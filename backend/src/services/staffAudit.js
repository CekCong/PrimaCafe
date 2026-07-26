async function recordStaffAction(
  client,
  req,
  { action, memberId = null, orderId = null, productId = null, details = {} }
) {
  await client.query(
    `
    INSERT INTO staff_action_log (
      staff_id,
      action,
      member_id,
      order_id,
      product_id,
      details
    )
    VALUES ($1, $2, $3, $4, $5, $6::jsonb)
    `,
    [
      req.auth.staffId,
      action,
      memberId,
      orderId,
      productId,
      JSON.stringify(details),
    ]
  );
}

module.exports = { recordStaffAction };
