# Đặc tả sản phẩm HSV EIU Portal

## 1. Ba khu vực

- Cổng công khai giới thiệu Hội Sinh viên EIU và các đơn vị, đăng tin tức, sự kiện, cuộc thi, văn bản và tra cứu GCN.
- Trang `/gioi-thieu?tab=co-cau` cho phép chọn nhánh tổ chức, tra cứu cán bộ theo tên, chức vụ hoặc khoa và mở hồ sơ phân công. Mỗi hàng chỉ hiện chức vụ của cán bộ tại đơn vị đang xem. Tìm kiếm theo chức vụ cũng giới hạn trong đơn vị đó. Danh bạ dùng email EIU của cán bộ có hồ sơ. Hồ sơ hiển thị ảnh đại diện, chuyên ngành và các chức vụ hiện có trong Ban Chấp hành, Ban Kiểm tra, ban chuyên môn, Chi hội, CLB, Đội hoặc Nhóm. Danh sách và hồ sơ chi tiết hiển thị số điện thoại của 15 thành viên Ban Chấp hành và cả 5 thành viên Ban Kiểm tra khóa II, kể cả ở đơn vị kiêm nhiệm. Chỉ thành viên Ban Chấp hành được hiển thị năm sinh. Máy chủ loại bỏ ngày, tháng sinh, MSSV và quê quán khỏi dữ liệu danh bạ gửi tới trình duyệt.
- Khi Hội viên đã đăng nhập, thanh tài khoản của cổng công khai hiển thị “Hội viên: {Họ và tên}” và dẫn về tab Trang cá nhân. Phiên Hội viên tách khỏi phiên E-Office.
- Đăng ký tự chuyển hồ sơ tới Chi hội số 01 theo khoa và khóa. Chi hội tiếp nhận từng người hoặc tất cả hồ sơ chờ. Đề nghị từ chối có lý do và đề nghị công nhận Hội viên nòng cốt do TCXDH duyệt theo Chi hội. Khi chuyển ngành, Chi hội hiện tại đề nghị chuyển sang Chi hội mới.
- Hội viên có thể gửi yêu cầu tham gia đến CLB, Đội hoặc Nhóm có tài khoản ngay cả ngoài đợt tuyển. Đơn vị nhận đơn và trả lời. TCXDH duyệt việc thêm hoặc gỡ thành viên ở từng đơn vị.
- Cơ sở Hội gửi thông báo trực tiếp trong danh sách thành viên. Tuyên giáo gửi thông báo nhanh đến Hội viên sau khi Thường trực phụ trách duyệt. Tuyên giáo có thể xác nhận xóa vĩnh viễn tin đã gỡ.
- `/portal` mở hồ sơ cá nhân cùng việc cần làm. Hội viên đăng nhập EIU để cập nhật ảnh, giới thiệu, thành tích, chức vụ và đăng bài. Hồ sơ và bài viết mặc định riêng tư. Sinh viên tự quyết định nội dung chia sẻ và có thể thu hồi liên kết.
- Hội viên xem ảnh đại diện và tên thành viên cùng đơn vị, theo dõi đơn ứng tuyển, lưu sự kiện, đăng ký hoạt động, điểm danh bằng QR, làm bài thi mô phỏng, xem kết quả, tra cứu GCN và lưu minh chứng riêng theo năm học trong sổ tay phấn đấu Sinh viên 5 tốt. Sổ chỉ phục vụ tự theo dõi. Sổ không nhận hồ sơ xét danh hiệu và không thêm bước xử lý cho cán bộ.
- TCXDH duyệt từng chức vụ trước khi sinh viên có thể chia sẻ. Thành tích và chức vụ có hai lựa chọn riêng tư độc lập, mặc định tắt.
- Mỗi Hội viên có đúng một Chi hội đang sinh hoạt mới được cấp thẻ HSV-MSSV. Hội viên có thể giữ nhiều chức vụ và tham gia nhiều CLB, Đội, Nhóm. QR dẫn đến riêng bản thẻ đã ký. Phong trào đặt HSVPoint cho hoạt động. Hạng tính theo tổng điểm trọn đời, cao nhất là Diamond khi vượt 200 HSVPoint.
- Hội viên có thể báo cáo vi phạm bài viết hoặc bình luận. Chỉ Tuyên giáo và Chủ tịch thấy mục này khi có báo cáo. Không tạo ticket.
- Quản lý nhân sự dùng MSSV để liên kết tài khoản Hội viên có sẵn. Họ tên, email và điện thoại do Hội viên quản lý. Chi hội có thể tìm theo MSSV trong danh sách của từng phiếu chuyển Chi hội hoặc đề nghị nòng cốt. Biểu mẫu đăng ký công khai chỉ kiểm tra trùng khi gửi.
- /workspace là E-Office. Chủ tịch và hai Phó Chủ tịch có tài khoản công vụ cá nhân. Văn phòng, các mảng chuyên môn, từng Chi hội và từng CLB, Đội, Nhóm có tài khoản dùng chung.

## 2. CƠ CẤU TỔ CHỨC NGHIỆP VỤ (THEO VĂN BẢN PHÁP LÝ KHÓA II, NK 2026 – 2028)

Hệ thống được thiết kế bám sát bộ văn bản pháp lý trong thư mục `/KNOWLEDGE`:
- **Quyết định 23/QĐ-HSV:** Quy chế làm việc của BCH HSV trường khóa II, nhiệm kỳ 2026 – 2028.
- **Quyết định 24/QĐ-HSV:** Quy chế về chức năng, nhiệm vụ, quyền hạn và cơ cấu tổ chức của Văn phòng HSV và các Ban Chuyên môn.
- **Thông báo 04/TB-HSV:** Phân công BCH và các đồng chí chủ chốt phụ trách các mảng công tác.
- **Quyết định 41/QĐ-HSV** quy định tiêu chuẩn xét chọn danh hiệu "Sinh viên 5 tốt", "Sinh viên 5 tốt tiêu biểu toàn trường" và "Tập thể Sinh viên 5 tốt" cấp trường (sửa đổi, bổ sung năm 2026).
- **Quyết định 28/QĐ-HSV:** Quy định về việc cấp Giấy chứng nhận (GCN) và công nhận ngày tình nguyện của Hội Sinh viên trường cho sinh viên EIU.
- **Sổ tay Sinh viên EIU (EIU Student Handbook 2026 – 2027):** Quy chế đào tạo học kỳ theo Quý (03 HK chính + 01 HK Hè), quy tắc cấu trúc Mã số sinh viên 10 chữ số, thang điểm 4.0, hệ thống 4 Khoa chuyên ngành + Khoa Giáo dục Đại cương, và 4 nhóm Câu lạc bộ sinh viên.
- **Báo cáo Phát triển Bền vững EIU (EIU Sustainability Report 2025):** Triết lý *"Nhân bản – Cộng đồng – Sáng tạo – Bền vững"*, 6 Giá trị cốt lõi (*Xuất sắc, Chính trực, Thiện chí, Hợp tác, Cộng đồng, Bền vững*) và gắn kết hoạt động sinh viên với 17 Mục tiêu Phát triển Bền vững của Liên Hợp Quốc (UN SDGs) & tiêu chuẩn "Sự kiện Xanh" (Không chai nhựa dùng một lần, EIU Green Giving, Thu gom pin).

### 2.1. Các Khối Đơn vị (`units`) trong Hệ thống (Chuẩn hóa theo Sơ đồ Cơ cấu Tổ chức đầy đủ Khóa II)

1. **Cấp Trường: Ban Chấp hành, Ban Thư ký & Ban Kiểm tra (Level 01):**
   - **Ban Chấp hành Hội Sinh viên trường (15 Đồng chí):** Cơ quan lãnh đạo cao nhất giữa 2 kỳ Đại hội.
     - **Ban Thư ký Hội Sinh viên trường (05 Đồng chí):**
       - 01 Chủ tịch Hội Sinh viên trường (phụ trách chung, chỉ đạo toàn diện).
       - 01 Phó Chủ tịch Thường trực (điều hành các hoạt động thường trực).
       - 01 Phó Chủ tịch, Trưởng Ban Kiểm tra (phụ trách công tác kiểm tra, giám sát).
       - 02 Ủy viên Ban Thư ký (phụ trách các mảng công tác thường trực của Hội).
     - **Các Ủy viên Ban Chấp hành (10 Đồng chí):**
       - 01 Ủy viên BCH kiêm Ủy viên Ban Kiểm tra.
       - 09 Ủy viên Ban Chấp hành (phụ trách các ban chuyên môn, cụm hoạt động Khoa, Chi hội và các CLB/Đội/Nhóm).
   - **Ban Kiểm tra Hội Sinh viên trường (05 Đồng chí):**
     - 01 Trưởng Ban Kiểm tra (do đồng chí Phó Chủ tịch HSV trường đảm nhiệm).
     - 01 Ủy viên Ban Kiểm tra (do đồng chí Ủy viên BCH đảm nhiệm).
     - 03 Ủy viên Ban Kiểm tra (các Ủy viên chuyên trách công tác kiểm tra, giám sát của Hội).

2. **Khối các Ban Chuyên môn Hội Sinh viên Trường (Level 02 - Quy mô 03 Ban):**
   - **Đơn vị 01 – Văn phòng Hội Sinh viên trường (Phòng 206.B06):**
     - *Cấp điều hành cao nhất (Ngang cấp):* 01 **Chánh Văn phòng** (phụ trách công tác đối ngoại với các phòng, ban trong nhà trường) & 01 **Tổng Thư ký** (điều hành các tác vụ nội bộ của Văn phòng).
     - *Cấp Phó Văn phòng:* 02 **Phó Chánh Văn phòng** (hỗ trợ đối ngoại, hành chính và điều phối nội bộ, văn thư - lưu trữ, tài chính - hậu cần).
     - *Lực lượng thực thi:* Cán bộ Văn phòng (Cán bộ ban) và Cộng tác viên Văn phòng (CTV ban).
   - **Đơn vị 02 – Ban Tổ chức và Xây dựng Hội:**
     - *Cấp Trưởng ban:* 01 **Trưởng ban Tổ chức và Xây dựng Hội** (phụ trách chung công tác tổ chức, nhân sự, phát triển Hội viên và quản lý hệ thống cơ sở Hội).
     - *Cấp Phó ban (05 Phó ban):*
       - 04 Phó ban kiêm **Cụm trưởng Cụm hoạt động theo Khoa** (QTKD, KT, CNTT, KHSK).
       - 01 Phó ban phụ trách **Quản lý Cụm CLB / Đội / Nhóm trực thuộc**.
     - *Lực lượng thực thi:* Cán bộ Ban Tổ chức - Xây dựng Hội và Cộng tác viên (CTV).
   - **Đơn vị 03 – Ban Tuyên giáo - Phong trào (02 Mảng chuyên môn, 06 Tiểu ban & Đội CTVXK):**
     - **Mảng Tuyên giáo:**
       - 01 Trưởng ban (Trưởng mảng Tuyên giáo) + 02 Phó ban (Mảng Tuyên giáo).
       - 03 Tiểu ban chuyên môn: **Tiểu ban Design**, **Tiểu ban Video**, **Tiểu ban Photo**.
       - Cán bộ Mảng Tuyên giáo & Cộng tác viên (CTV).
     - **Mảng Phong trào:**
       - 01 Trưởng ban (Trưởng mảng Phong trào) + 02 Phó ban (Mảng Phong trào).
       - 03 Tiểu ban chuyên môn: **Tiểu ban Tài chính**, **Tiểu ban Nội dung - Kịch bản**, **Tiểu ban MC**.
       - **Đội Cộng tác viên Xung kích (Đội CTVXK):** Đơn vị trực thuộc Mảng Phong trào, trực tiếp quản lý 02 tiểu ban:
         - *Tiểu ban Hậu cần - Sân khấu*
         - *Tiểu ban Lễ tân - Khánh tiết - Văn thể mỹ*
       - Cán bộ Mảng Phong trào & Cộng tác viên (CTV).

3. **Khối Chi hội trực thuộc (Level 03A - Chính xác 25 Chi hội):**
   - Phân bố theo **04 Khoa (Cụm hoạt động)** và **06 Cụm thi đua khóa (2021 – 2026)**:
     - **Khoa Quản trị Kinh doanh (QTKD - 06 Chi hội):** `21QTKD01`, `22QTKD01`, `23QTKD01`, `24QTKD01`, `25QTKD01`, `26QTKD01`.
     - **Khoa Kỹ thuật (KT - 06 Chi hội):** `21KT01`, `22KT01`, `23KT01`, `24KT01`, `25KT01`, `26KT01`.
     - **Khoa Công nghệ Thông tin (CNTT - 07 Chi hội):** `21CNTT01`, `22CNTT01`, `23CNTT01`, `24CNTT01`, `25CNTT01`, `25CNTT02`, `26CNTT01`.
     - **Khoa Khoa học Sức khỏe (KHSK - 06 Chi hội):** `21KHSK01`, `22KHSK01`, `23KHSK01`, `24KHSK01`, `25KHSK01`, `26KHSK01`.
   - Danh bạ công khai tại `/to-chuc?tab=chi-hoi` liệt kê cả 25 Chi hội theo khóa. Có thể lọc theo khoa, khóa và Chi hội đã có danh sách Ban Chấp hành, hoặc tìm theo mã và tên cán bộ có dấu hay không dấu.
   - Danh bạ và trang riêng dùng sĩ số từng Chi hội trong `CHI_HOI_LIST` làm số hội viên. Khóa 25 CNTT gồm 146 hội viên ở `25CNTT01` và 145 ở `25CNTT02`. Tổng số hội viên tính theo kết quả đang hiển thị.
   - Người xem có thể mở từng dòng để xem Ban Chấp hành và email người đại diện. Nếu chưa có danh sách, hiển thị liên hệ Cụm trưởng. Trang riêng ưu tiên cùng thông tin này, sau đó mới đến phần Tập thể Sinh viên 5 tốt.
   - **Cơ cấu tổ chức mỗi Chi hội (Chuẩn 05 đồng chí BCH Chi hội):**
     - 01 Chi hội trưởng
     - 02 Chi hội phó
     - 02 Ủy viên Ban Chấp hành Chi hội
     - Tập thể: Các Hội viên ưu tú và Các Hội viên Chi hội.

4. **Khối Câu lạc bộ / Đội / Nhóm trực thuộc (Level 03B - Toàn bộ 30 Đơn vị chia 4 nhóm lĩnh vực):**
   - **Cơ cấu tổ chức mỗi CLB / Đội / Nhóm (Chuẩn 05 đồng chí Ban Chủ nhiệm):**
     - 01 Chủ nhiệm
     - 02 Phó Chủ nhiệm
     - 02 Ủy viên Ban Chủ nhiệm
     - Tập thể: Thành viên chính thức và Cộng tác viên (CTV).
   - **Danh mục 30 CLB/Đội/Nhóm trực thuộc Hội Sinh viên trường (theo danh sách chính thức):**
     - **I. Khối Học thuật (06 CLB):**
       1. *CLB Học thuật Honors Club* (Becamex Business School Honors Club)
       2. *CLB Học thuật EIU IT Club* (Khoa Công nghệ Thông tin)
       3. *CLB Học thuật BBS Finance Club* (Tài chính - Ngân hàng)
       4. *CLB Học thuật EIU Korean Club* (Tiếng Hàn & Văn hóa Hàn Quốc)
       5. *CLB Học thuật EIU Student Technical Club* (Khoa Kỹ thuật)
       6. *CLB Học thuật EIU Economics Club* (Kinh tế học)
     - **II. Khối Nghệ thuật (10 CLB):**
       1. *CLB Nghệ thuật EIU The Voice Up Club* (Kỹ năng MC, Dẫn chương trình & Giao tiếp)
       2. *CLB Nghệ thuật EIU Kurume Club* (Văn hóa, Cosplay & Giao lưu Nhật Bản)
       3. *CLB Nghệ thuật Soarers Club* (Âm nhạc, Acoustic)
       4. *CLB Nghệ thuật Bumblebee Dance Club* (Vũ đạo & Nhảy hiện đại)
       5. *CLB Nghệ thuật Passion Club* (Văn nghệ & Nghệ thuật biểu diễn)
       6. *CLB Nghệ thuật EIU Photography Club (EPC)* (Nhiếp ảnh & Truyền thông thị giác)
       7. *CLB Nghệ thuật The Villains*
       8. *CLB Nghệ thuật The Rising Ether Club*
       9. *CLB Nghệ thuật Helios Cheer Club* (Cheerleading / Cổ động)
       10. *CLB Nghệ thuật Nauzzy Dance*
     - **III. Khối Thể thao (07 CLB):**
       1. *CLB Thể thao FireLions* (CLB Bóng rổ EIU Basketball)
       2. *CLB Thể thao EIU Football Club* (CLB Bóng đá)
       3. *CLB Thể thao EIU ACE Volleyball Club* (CLB Bóng chuyền)
       4. *CLB Thể thao EIU Badminton Club* (CLB Cầu lông)
       5. *CLB Thể thao EIU Ping-Pong Club* (CLB Bóng bàn)
       6. *CLB Thể thao EIU Calisthenics Club* (Thể dục thể hình đường phố)
       7. *CLB Thể thao EIU Taekwondo Club* (Võ thuật Taekwondo)
     - **IV. Khối Cộng đồng & Tình nguyện (07 CLB / Đội):**
       1. *CLB Cộng đồng Sunshine Club* (Chủ nhiệm: Trần Thị Tuyết Nhi - Hoạt động thiện nguyện)
       2. *CLB Cộng đồng Blood Donation Club* (CLB Hiến máu tình nguyện EIU - Chủ nhiệm: Nguyễn Duy Huân)
       3. *CLB Cộng đồng EIU BEAM Club* (CLB Truyền thông & Sự kiện - Chủ nhiệm: Đào Văn Thanh)
       4. *CLB Cộng đồng EIU Hospitality Club* (Chủ nhiệm: Lê Trần Bảo Trân)
       5. *CLB Cộng đồng EIU First Aid Club* (CLB Sơ cấp cứu y tế học đường - Chủ nhiệm: Hà Thị Kim Phụng)
       6. *CLB Cộng đồng Sinh viên 5 tốt* (Chủ nhiệm: Nguyễn Mai Gia Tường - Đồng hành rèn luyện phong trào SV5T)
       7. *Đội Cộng tác viên Xung kích* (Đội trưởng: Nguyễn Thanh Đạt - Đội hình thanh niên xung kích cấp trường)

---

## 3. Nghiệp vụ

[Đặc tả E-Office và Hồ sơ Hội viên](04_EOFFICE_SPEC.md) quy định danh mục tài khoản, phạm vi quyền, luồng công bố, cấp GCN, báo cáo cơ sở Hội và sổ hoạt động nội bộ. Cơ cấu tổ chức ở mục 2 mô tả trách nhiệm và tên đơn vị. Quyền ứng dụng được cấp theo tài khoản và nhiệm vụ trong luồng.

Căn cứ nghiệp vụ gồm QĐ 23 về quy chế làm việc, QĐ 24 về nhiệm vụ Văn phòng và các ban, TB 04 về phân công, QĐ 28 về GCN và QĐ 41 về danh hiệu Sinh viên 5 tốt. Xác nhận thẩm quyền và quy trình áp dụng trước khi đưa vào vận hành.

Phong trào chọn hạn đăng ký riêng cho từng hoạt động, mặc định 00:00 đầu ngày diễn ra theo giờ Việt Nam. Thẻ sự kiện và màn hình đăng ký dùng cùng hạn và số chỗ. Chỉ hiện nút lưu sự kiện khi dịch vụ Hội viên mở.

Cả hai luồng thi đều là mô phỏng. Xác nhận đóng trang hoặc tải lại khi đang thi kết thúc một lượt. Sinh viên tự chọn lưu từng kết quả đạt vào một tiêu chuẩn của Sổ tay. Tách môi trường và khóa ký thẻ mẫu. Chỉ triển khai cấp thẻ và thi chính thức khi có dữ liệu, xác thực và kiểm tra quyền trên máy chủ.

## 4. Nghiệm thu bản mẫu

Dùng dữ liệu giả lập trong trình duyệt để kiểm tra các luồng giữa hai khu vực đăng nhập và cổng công khai. Tách phiên Hội viên và E-Office. Giữ nhận diện EIU và HSV trong [hệ thống thiết kế](02_DESIGN_SYSTEM.md). Bản mẫu được nghiệm thu theo các kịch bản trong [đặc tả E-Office](04_EOFFICE_SPEC.md#5-kịch-bản-nghiệm-thu).
