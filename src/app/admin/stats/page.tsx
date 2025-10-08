"use client";
import { useEffect, useState, useCallback } from "react";
import { App as AntdApp, DatePicker, Table, Space, Statistic, Card, Row, Col } from "antd";
import dayjs, { Dayjs } from "dayjs";
import { api } from "@/lib/api";
import { ensureAuthedOrRedirect } from "@/lib/auth";

type RowItem = {
  agent_id: number;
  user_name?: string | null;
  used_codes_this_month: number;
  total_used_codes: number;
  unused_codes: number;
};

export default function AdminStatsPage() {
  const { message } = AntdApp.useApp();
  const [month, setMonth] = useState<Dayjs>(dayjs());
  const [items, setItems] = useState<RowItem[]>([]);
  const [totalUsedThisMonth, setTotalUsedThisMonth] = useState(0);
  const [totalAgents, setTotalAgents] = useState(0);

  useEffect(() => {
    ensureAuthedOrRedirect();
  }, []);

  const fetchData = useCallback(async () => {
    try {
      const m = month.format("YYYY-MM");
      const { data } = await api.get("/admin/stats/agents/overview", { params: { month: m } });
      setItems(data.items);
      setTotalUsedThisMonth(data.total_used_this_month);
      setTotalAgents(data.total_agents);
    } catch (e: unknown) {
      const error = e as { response?: { data?: { detail?: string } } };
      message.error(error?.response?.data?.detail ?? "加载失败");
    }
  }, [month, message]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return (
    <div style={{ padding: 16 }}>
      <Space style={{ marginBottom: 12 }}>
        <DatePicker picker="month" value={month} onChange={(v) => v && setMonth(v)} />
      </Space>
      <Row gutter={[16, 16]} style={{ marginBottom: 12 }}>
        <Col xs={12} md={6}>
          <Card>
            <Statistic title="代理数" value={totalAgents} />
          </Card>
        </Col>
        <Col xs={12} md={6}>
          <Card>
            <Statistic title="本月总销售数" value={totalUsedThisMonth} />
          </Card>
        </Col>
      </Row>
      <Table
        rowKey="agent_id"
        dataSource={items}
        columns={[
          { title: "代理ID", dataIndex: "agent_id", width: 120 },
          { title: "昵称", dataIndex: "user_name" },
          { title: "本月销售", dataIndex: "used_codes_this_month", width: 140 },
          { title: "累计销售", dataIndex: "total_used_codes", width: 140 },
          { title: "库存(未使用)", dataIndex: "unused_codes", width: 160 },
        ]}
        pagination={false}
        scroll={{ x: 900 }}
      />
    </div>
  );
}
