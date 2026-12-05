-- Apply after black-elite-auctions-completion.sql.
-- A challenger can be outbid within the same transaction by an existing proxy.
CREATE TRIGGER dd_auction_notify_proxy_challenger AFTER UPDATE OF winning_bid_id ON dd_auctions
 WHEN NEW.status='live' AND NEW.winning_bid_id LIKE '%:proxy'
BEGIN
 INSERT INTO dd_auction_notifications(id,auction_id,member_id,kind)
 SELECT offer.id||':proxy-outbid',NEW.id,offer.member_id,'outbid'
 FROM dd_auction_offers offer
 WHERE offer.id=substr(NEW.winning_bid_id,1,length(NEW.winning_bid_id)-6)
   AND offer.auction_id=NEW.id AND offer.member_id<>NEW.highest_member_id;
END;
