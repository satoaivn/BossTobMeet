import type { BossGender } from "../types/game";

const maleLines = {
  start: "Họp lúc tám giờ. Giờ là tám giờ rồi em!",
  hit: "Cái bàn đó chưa hết khấu hao đâu!",
  brawl: "Ê! Hai đứa kia cãi nhau sao đánh luôn cả tôi?!",
  walker: "Đi đứng nhìn đường chứ, sếp đang vội!",
  coffee: "Á! Bộ vest mới may của tôi dính đầy cà phê rồi!!",
  trash: "Tối om rồi! Ai úp cả thùng rác lên đầu tôi thế này?!",
  mop: "Cô lao công ơi, sàn mới lau trơn quá, trượt mất ghế rồi!!",
  heal: "Đúng thứ sếp cần! Khỏe hẳn ra!",
  boost: "Tốc độ này mới kịp KPI!",
  wobble: "Phanh đi em, cà phê sắp đổ rồi!",
  nearFinish: "Thấy phòng họp rồi! Chỉnh lại cà vạt nào.",
  win: "Tốt lắm! Giờ ai mang laptop lên nhỉ?",
  elevator: "Lên tầng thôi!",
};
const femaleLines: typeof maleLines = {
  ...maleLines,
  start: "Họp lúc tám giờ rồi em ơi, chị sắp trễ rồi!",
  brawl: "Ê! Hai đứa kia cãi nhau sao vung tay trúng cả chị?!",
  walker: "Đi đứng nhìn đường nhé em, chị đang gấp lắm!",
  coffee: "Á! Bộ đầm mới mua của chị dính đầy cà phê rồi!!",
  trash: "Tối om rồi! Ai úp cả thùng rác lên tóc chị thế này?!",
  mop: "Cô lao công ơi, sàn trơn quá trượt ghế của chị rồi!!",
  nearFinish: "Thấy phòng họp rồi! Chỉnh lại tóc tai nào.",
  win: "Xuất sắc! Cuối tháng chị thưởng trà sữa nhé!",
};
export type DialogueEvent = keyof typeof maleLines;
export function pickDialogue(
  event: DialogueEvent,
  floorIndex = 0,
  gender: BossGender = "male",
) {
  const lines = gender === "female" ? femaleLines : maleLines;
  if (event === "heal")
    return (
      (gender === "female"
        ? [
            "Espresso đậm đặc đúng gu chị! Tỉnh táo ngay!",
            "Chốt được hợp đồng lớn! Chị khỏe hẳn ra!",
            "Trà sữa 50% đường, em hiểu ý chị đấy!",
          ]
        : [
            "Espresso đậm đặc đúng gu! Tỉnh táo ngay!",
            "Chốt được hợp đồng lớn! Khỏe hẳn ra!",
            "Trà sữa 50% đường, em hiểu ý sếp đấy!",
          ])[floorIndex % 3] ?? lines.heal
    );
  if (event === "elevator")
    return (
      [
        "Lên tầng thôi!",
        "Qua Kinh doanh, nhớ né mấy đơn hàng!",
        "Đừng đụng máy chủ, mất mạng cả công ty!",
        "Đi nhẹ thôi, bên này toàn giám đốc!",
      ][floorIndex] ?? lines.elevator
    );
  return lines[event];
}
