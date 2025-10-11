"use client";
import { useCallback, useEffect, useState } from "react";
import { App as AntdApp, Button, Form, Input, InputNumber, Modal, Radio, Space, Table, Tooltip, Checkbox, Popconfirm } from "antd";
import { api } from "@/lib/api";
import { ensureAuthedOrRedirect } from "@/lib/auth";

type ExamItem = {
  id: number;
  question: string;
  options?: Record<string, string> | null;
  answer?: string | null;
  analysis?: string | null;
  image_url?: string | null;
  question_type?: string | null;
  subject_type?: number | null;
  created_at?: string;
  updated_at?: string;
};

type ListResp = { total: number; items: ExamItem[] };

function normalizeAnswerForUI(qt: string | undefined | null, ans: string | undefined | null) {
  if (!ans) return ans;
  if (qt === "多选题") return ans.split(",");
  return ans;
}

function normalizeAnswerForAPI(qt: string | undefined | null, ans: string | string[] | undefined) {
  if (!ans || (Array.isArray(ans) && ans.length === 0)) return undefined;
  if (qt === "多选题" && Array.isArray(ans)) return (ans as string[]).join(",");
  return ans as string;
}

export default function AdminExamQuestionsPage() {
  const { message } = AntdApp.useApp();
  const [loading, setLoading] = useState(false);
  const [rows, setRows] = useState<ExamItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [keyword, setKeyword] = useState(""); // 已提交的搜索词
  const [keywordDraft, setKeywordDraft] = useState(""); // 输入中的未提交搜索词
  const [editOpen, setEditOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [current, setCurrent] = useState<ExamItem | null>(null);
  const [form] = Form.useForm();
  const [createForm] = Form.useForm();
  // 已移除断点依赖变量（未使用）

  useEffect(() => {
    ensureAuthedOrRedirect();
  }, []);

  const fetchList = useCallback(async () => {
    try {
      setLoading(true);
      const params: Record<string, string | number> = { page, page_size: pageSize };
      if (keyword.trim()) params.keyword = keyword.trim();
      const { data } = await api.get<ListResp>("/admin/exam-questions", { params });
      setRows(data.items);
      setTotal(data.total);
    } catch (e: unknown) {
      const error = e as { response?: { data?: { detail?: string } } };
      message.error(error?.response?.data?.detail ?? "加载失败");
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, keyword, message]);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

  const onSearch = () => {
    setPage(1);
    setKeyword(keywordDraft);
  };

  const columns = [
    { title: "ID", dataIndex: "id", width: 80 },
    {
      title: "题干",
      dataIndex: "question",
      width: 420,
      ellipsis: { showTitle: false },
      render: (text: string) => (
        <Tooltip title={text}>
          <span style={{ maxWidth: 400, display: "inline-block" }}>{text}</span>
        </Tooltip>
      ),
    },
    { title: "题型", dataIndex: "question_type", width: 100 },
    {
      title: "答案",
      dataIndex: "answer",
      width: 140,
      render: (val: string, r: ExamItem) => (r.question_type === "多选题" ? (val || "").split(",").join(" / ") : val || ""),
    },
    { title: "更新时间", dataIndex: "updated_at", width: 180 },
    {
      title: "操作",
      key: "action",
      fixed: "right" as const,
      width: 180,
      render: (_: unknown, record: ExamItem) => (
        <Space>
          <Button size="small" onClick={() => openEdit(record)}>编辑</Button>
          <Popconfirm
            title="确认删除该题目？"
            okText="删除"
            okButtonProps={{ danger: true }}
            cancelText="取消"
            onConfirm={async () => {
              try {
                await api.delete(`/admin/exam-questions/${record.id}`);
                message.success("已删除");
                // 若当前页删除到空，可考虑回退一页；此处先简单刷新
                fetchList();
              } catch (e: unknown) {
                const error = e as { response?: { data?: { detail?: string } } };
                message.error(error?.response?.data?.detail ?? "删除失败");
              }
            }}
          >
            <Button size="small" danger>删除</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  function openEdit(r: ExamItem) {
    setCurrent(r);
    form.setFieldsValue({
      question: r.question,
      question_type: r.question_type || "单选题",
      subject_type: r.subject_type,
      analysis: r.analysis,
      image_url: r.image_url,
      // 将 options Map 映射到 A-D
      option_a: (r.options as Record<string, string> | null | undefined)?.["A"],
      option_b: (r.options as Record<string, string> | null | undefined)?.["B"],
      option_c: (r.options as Record<string, string> | null | undefined)?.["C"],
      option_d: (r.options as Record<string, string> | null | undefined)?.["D"],
      answer: normalizeAnswerForUI(r.question_type, r.answer),
    });
    setEditOpen(true);
  }

  return (
    <div style={{ padding: 16 }}>
      <Space style={{ marginBottom: 12 }} wrap>
        <Input.Search
          placeholder="按题干搜索（回车或点击搜索）"
          allowClear
          value={keywordDraft}
          onSearch={onSearch}
          onChange={(e) => setKeywordDraft(e.target.value)}
          style={{ width: 320 }}
        />
        <Space>
          <Button onClick={onSearch} type="primary">搜索</Button>
          <Button onClick={() => setCreateOpen(true)}>新增题目</Button>
        </Space>
      </Space>

      <Table
        rowKey="id"
        loading={loading}
        dataSource={rows}
        columns={columns}
        scroll={{ x: 1000 }}
        pagination={{
          total,
          current: page,
          pageSize,
          showSizeChanger: true,
          onChange: (p, ps) => { setPage(p); setPageSize(ps); },
        }}
      />

      {/* 编辑弹窗 */}
      <Modal
        title={`编辑题目 #${current?.id ?? ''}`}
        open={editOpen}
        onCancel={() => setEditOpen(false)}
        onOk={async () => {
          try {
            type EditFormValues = {
              question: string;
              question_type: string;
              subject_type?: number;
              analysis?: string;
              image_url?: string;
              option_a?: string;
              option_b?: string;
              option_c?: string;
              option_d?: string;
              answer?: string | string[];
            };
            type ExamQuestionUpdatePayload = {
              question?: string;
              question_type?: string;
              subject_type?: number;
              analysis?: string;
              image_url?: string;
              option_a?: string;
              option_b?: string;
              option_c?: string;
              option_d?: string;
              answer?: string;
            };
            const v = (await form.validateFields()) as EditFormValues;
            const payload: ExamQuestionUpdatePayload = {
              question: v.question,
              question_type: v.question_type,
              subject_type: v.subject_type,
              analysis: v.analysis,
              image_url: v.image_url,
              option_a: v.option_a,
              option_b: v.option_b,
              option_c: v.option_c,
              option_d: v.option_d,
              answer: normalizeAnswerForAPI(v.question_type, v.answer),
            };
            await api.patch(`/admin/exam-questions/${current?.id}`, payload);
            setEditOpen(false);
            message.success("已保存");
            fetchList();
          } catch (e: unknown) {
            if (e && typeof e === 'object' && 'errorFields' in e) return;
            const error = e as { response?: { data?: { detail?: string } } };
            message.error(error?.response?.data?.detail ?? "保存失败");
          }
        }}
        width={720}
      >
        <Form form={form} layout="vertical">
          <Form.Item name="question" label="题干" rules={[{ required: true, message: "请输入题干" }]}>
            <Input.TextArea rows={3} maxLength={1000} showCount />
          </Form.Item>
          <Space size={12} style={{ width: "100%" }}>
            <Form.Item name="question_type" label="题型" style={{ flex: 1 }}>
              <Radio.Group optionType="button" buttonStyle="solid">
                <Radio.Button value="单选题">单选</Radio.Button>
                <Radio.Button value="多选题">多选</Radio.Button>
                <Radio.Button value="判断题">判断</Radio.Button>
              </Radio.Group>
            </Form.Item>
            <Form.Item name="subject_type" label="科目" style={{ width: 160 }}>
              <InputNumber min={0} style={{ width: 140 }} />
            </Form.Item>
          </Space>
          <Space size={12} wrap>
            <Form.Item name="option_a" label="A" style={{ width: 320 }}>
              <Input />
            </Form.Item>
            <Form.Item name="option_b" label="B" style={{ width: 320 }}>
              <Input />
            </Form.Item>
            <Form.Item name="option_c" label="C" style={{ width: 320 }}>
              <Input />
            </Form.Item>
            <Form.Item name="option_d" label="D" style={{ width: 320 }}>
              <Input />
            </Form.Item>
          </Space>
          <Form.Item shouldUpdate>
            {() => {
              const qt = form.getFieldValue("question_type");
              if (qt === "多选题") {
                return (
                  <Form.Item name="answer" label="答案（多选）">
                    <Checkbox.Group options={["A", "B", "C", "D"]} />
                  </Form.Item>
                );
              }
              if (qt === "判断题") {
                return (
                  <Form.Item name="answer" label="答案（判断）">
                    <Radio.Group>
                      <Radio value="正确">正确</Radio>
                      <Radio value="错误">错误</Radio>
                    </Radio.Group>
                  </Form.Item>
                );
              }
              return (
                <Form.Item name="answer" label="答案（单选）">
                  <Radio.Group>
                    <Radio value="A">A</Radio>
                    <Radio value="B">B</Radio>
                    <Radio value="C">C</Radio>
                    <Radio value="D">D</Radio>
                  </Radio.Group>
                </Form.Item>
              );
            }}
          </Form.Item>
          <Form.Item name="analysis" label="解析">
            <Input.TextArea rows={3} maxLength={2000} showCount />
          </Form.Item>
          <Form.Item name="image_url" label="图片URL">
            <Input placeholder="https://..." />
          </Form.Item>
        </Form>
      </Modal>

      {/* 新增弹窗 */}
      <Modal
        title="新增题目"
        open={createOpen}
        onCancel={() => setCreateOpen(false)}
        onOk={async () => {
          try {
            type CreateFormValues = {
              question: string;
              question_type: string;
              subject_type?: number;
              analysis?: string;
              image_url?: string;
              option_a?: string;
              option_b?: string;
              option_c?: string;
              option_d?: string;
              answer?: string | string[];
            };
            type ExamQuestionCreatePayload = {
              question: string;
              question_type?: string;
              subject_type?: number;
              analysis?: string;
              image_url?: string;
              option_a?: string;
              option_b?: string;
              option_c?: string;
              option_d?: string;
              answer?: string;
            };
            const v = (await createForm.validateFields()) as CreateFormValues;
            const payload: ExamQuestionCreatePayload = {
              question: v.question,
              question_type: v.question_type,
              subject_type: v.subject_type,
              analysis: v.analysis,
              image_url: v.image_url,
              option_a: v.option_a,
              option_b: v.option_b,
              option_c: v.option_c,
              option_d: v.option_d,
              answer: normalizeAnswerForAPI(v.question_type, v.answer),
            };
            await api.post(`/admin/exam-questions`, payload);
            setCreateOpen(false);
            createForm.resetFields();
            message.success("创建成功");
            setPage(1);
            fetchList();
          } catch (e: unknown) {
            if (e && typeof e === 'object' && 'errorFields' in e) return;
            const error = e as { response?: { data?: { detail?: string } } };
            message.error(error?.response?.data?.detail ?? "创建失败");
          }
        }}
        width={720}
      >
        <Form form={createForm} layout="vertical" initialValues={{ question_type: "单选题" }}>
          <Form.Item name="question" label="题干" rules={[{ required: true, message: "请输入题干" }]}>
            <Input.TextArea rows={3} maxLength={1000} showCount />
          </Form.Item>
          <Space size={12} style={{ width: "100%" }}>
            <Form.Item name="question_type" label="题型" style={{ flex: 1 }}>
              <Radio.Group optionType="button" buttonStyle="solid">
                <Radio.Button value="单选题">单选</Radio.Button>
                <Radio.Button value="多选题">多选</Radio.Button>
                <Radio.Button value="判断题">判断</Radio.Button>
              </Radio.Group>
            </Form.Item>
            <Form.Item name="subject_type" label="科目" style={{ width: 160 }}>
              <InputNumber min={0} style={{ width: 140 }} />
            </Form.Item>
          </Space>
          <Space size={12} wrap>
            <Form.Item name="option_a" label="A" style={{ width: 320 }}>
              <Input />
            </Form.Item>
            <Form.Item name="option_b" label="B" style={{ width: 320 }}>
              <Input />
            </Form.Item>
            <Form.Item name="option_c" label="C" style={{ width: 320 }}>
              <Input />
            </Form.Item>
            <Form.Item name="option_d" label="D" style={{ width: 320 }}>
              <Input />
            </Form.Item>
          </Space>
          <Form.Item shouldUpdate>
            {() => {
              const qt = createForm.getFieldValue("question_type");
              if (qt === "多选题") {
                return (
                  <Form.Item name="answer" label="答案（多选）">
                    <Checkbox.Group options={["A", "B", "C", "D"]} />
                  </Form.Item>
                );
              }
              if (qt === "判断题") {
                return (
                  <Form.Item name="answer" label="答案（判断）">
                    <Radio.Group>
                      <Radio value="正确">正确</Radio>
                      <Radio value="错误">错误</Radio>
                    </Radio.Group>
                  </Form.Item>
                );
              }
              return (
                <Form.Item name="answer" label="答案（单选）">
                  <Radio.Group>
                    <Radio value="A">A</Radio>
                    <Radio value="B">B</Radio>
                    <Radio value="C">C</Radio>
                    <Radio value="D">D</Radio>
                  </Radio.Group>
                </Form.Item>
              );
            }}
          </Form.Item>
          <Form.Item name="analysis" label="解析">
            <Input.TextArea rows={3} maxLength={2000} showCount />
          </Form.Item>
          <Form.Item name="image_url" label="图片URL">
            <Input placeholder="https://..." />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

// 已改用 antd Checkbox.Group 直接渲染
