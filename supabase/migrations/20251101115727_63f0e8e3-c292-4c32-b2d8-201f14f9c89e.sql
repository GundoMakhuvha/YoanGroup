-- Update the amount column to be generated as a stored column
ALTER TABLE boq_items 
DROP COLUMN amount;

ALTER TABLE boq_items 
ADD COLUMN amount numeric GENERATED ALWAYS AS (quantity * rate) STORED;