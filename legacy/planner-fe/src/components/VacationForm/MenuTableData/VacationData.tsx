import React, { useState, useEffect } from 'react';
import { Table, Tag, Space, ConfigProvider, notification, Tooltip } from 'antd';
import styles from './vacationData.module.css';
import { CheckCircleFilled, CloseCircleFilled } from '@ant-design/icons';
import axios from 'axios';

type Props = {
  data: any[];
  currentUserRole: any;
};

const VacationData: React.FC<Props> = ({ data, currentUserRole }) => {
  const [tableData, setTableData] = useState<any[]>(data);
  const userToken = document.cookie.match(/user-token=([^;]+)/);
  const myUrl = process.env.REACT_APP_SERVER;  

  useEffect(() => {
    setTableData(data);
  }, [data]);

  const approved = async (record: any, isApproved: boolean) => {
    const reqId = record._id;

    const updatedData = tableData.map((item) =>
      item._id === reqId
        ? {
            ...item,
            teamLeadApproved:
              currentUserRole === 'teamLead'
                ? item.teamLeadApproved === isApproved
                  ? null
                  : isApproved
                : item.teamLeadApproved,
            departmentLeadApproved:
              currentUserRole === 'departmentLead'
                ? item.departmentLeadApproved === isApproved
                  ? null
                  : isApproved
                : item.departmentLeadApproved,
            status:
              currentUserRole === 'departmentLead'
                ? item.departmentLeadApproved === isApproved
                  ? 'pending'
                  : isApproved
                    ? 'approved'
                    : 'rejected'
                : item.status,
          }
        : item,
    );

    setTableData(updatedData);
    const obj = updatedData.find((item) => item._id === reqId);
    const approved =
      currentUserRole === 'teamLead'
        ? obj.teamLeadApproved
        : obj.departmentLeadApproved;

    try {
      const response = await axios.put(
        `${myUrl}/vacation/update-request`,
        {
          reqId: reqId,
          approved: approved,
        },
        {
          withCredentials: true,
          headers: { Authorization: `Bearer ${userToken && userToken[1]}` },
        },
      );

      if (response.status !== 200) {
        const errorText = response?.data?.msg;
        console.error('Response error:', errorText);
        throw new Error(`HTTP error! status: ${response.status}`);
      }

    } catch (error: any) {
      console.error('Detailed error:', error);
      notification.error({
        key: `date-${Date.now()}`,
        message: '!שגיאה בעדכון הבקשה',
      });

      setTableData((prevData) =>
        prevData.map((item) =>
          item._id === reqId
            ? {
                ...item,
                teamLeadApproved: item.teamLeadApproved,
                departmentLeadApproved: item.departmentLeadApproved,
                status: item.status,
              }
            : item,
        ),
      );
    }
  };

  const getColumns = () => {
    const workColumns = [
      {
        title: <span className={styles.title}>כותרת</span>,
        dataIndex: 'title',
        key: 'title',
        render: (name: string) => {
          if (!name) return null;
          const isLongText = name.length > 17;
          const displayText = isLongText ? `${name.substring(0, 10)}...` : name;
          return isLongText ? (
            <Tooltip title={name}>
              <div className={styles['cell']}>{displayText}</div>
            </Tooltip>
          ) : (
            <div className={styles['cell']}>{displayText}</div>
          );
        },
      },
      {
        title: <span className={styles.title}>תיאור</span>,
        dataIndex: 'description',
        key: 'description',
        render: (name: string) => {
          if (!name) return null;
          const isLongText = name.length > 17;
          const displayText = isLongText ? `${name.substring(0, 10)}...` : name;
          return isLongText ? (
            <Tooltip title={name}>
              <div className={styles['cell']}>{displayText}</div>
            </Tooltip>
          ) : (
            <div className={styles['cell']}>{displayText}</div>
          );
        },
      },
      {
        title: <span className={styles.title}>תאריכים</span>,
        key: 'dates',
        width: 190,
        render: (_: any, record: any) => (
          <div>
            <div className={styles['cell']}>
              {new Date(record.startDate).toLocaleDateString('he-IL')}-
              {new Date(record.endDate).toLocaleDateString('he-IL')}
            </div>
          </div>
        ),
      },
    ];

    let columns: any[] = [];

    if (
      currentUserRole === 'teamLead' ||
      currentUserRole === 'departmentLead'
    ) {
      columns.push({
        title: <span className={styles.title}>שם</span>,
        dataIndex: 'fullName',
        key: 'fullName',
        render: (name: string) => {
          if (!name) return null;
          const isLongText = name.length > 17;
          const displayText = isLongText ? `${name.substring(0, 12)}...` : name;
          return isLongText ? (
            <Tooltip title={name}>
              <div className={styles['cell']}>{displayText}</div>
            </Tooltip>
          ) : (
            <div className={styles['cell']}>{displayText}</div>
          );
        },
      });
    }

    columns.push(...workColumns);

    if (currentUserRole === 'readonly') {
      columns.push({
        title: <span className={styles.title}>תאריך בקשה</span>,
        dataIndex: 'createdAt',
        key: 'createdAt',
        render: (date: string) => (
          <div className={styles['cell']}>
            {' '}
            {new Date(date).toLocaleDateString('he-IL')}
          </div>
        ),
      });
    }

    if (currentUserRole === 'teamLead') {
      columns.push(
        {
          title: <span className={styles.title}>אישור</span>,
          key: 'teamLeadApproved',
          render: (_, record: any) => (
            <Space className={styles['cell']}>
              <CheckCircleFilled
                style={{
                  fontSize: 18,
                  color:
                    record.teamLeadApproved === true ? '#4CAF50' : '#83b05087',
                }}
                onClick={() => approved(record, true)}
              />
              <CloseCircleFilled
                style={{
                  fontSize: 18,
                  color:
                    record.teamLeadApproved === false ? '#F44336' : '#e8bfbfff',
                }}
                onClick={() => approved(record, false)}
              />
            </Space>
          ),
        },
        {
          title: <span className={styles.title}>סטטוס ככדכג</span>,
          key: 'departmentLeadApproved',
          dataIndex: 'departmentLeadApproved',
          render: (status: boolean | null) => {
            let color = 'default';
            if (status === true) {
              color = '#B6D1D9';
              return (
                <div className={styles['cell']}>
                  <Tag
                    className={styles.tags}
                    style={{ backgroundColor: color }}
                  >
                    אושר
                  </Tag>
                </div>
              );
            } else if (status === false) {
              color = '#D9B6B6';
              return (
                <div className={styles['cell']}>
                  <Tag
                    className={styles.tags}
                    style={{ backgroundColor: color }}
                  >
                    לא אושר
                  </Tag>
                </div>
              );
            } else {
              color = '#E3DACB';
              return (
                <div className={styles['cell']}>
                  <Tag
                    className={styles.tags}
                    style={{ backgroundColor: color }}
                  >
                    טרם אושר
                  </Tag>
                </div>
              );
            }
          },
        },
      );
    }

    if (currentUserRole === 'departmentLead') {
      columns.push(
        {
          title: <span className={styles.title}>אישור</span>,
          key: 'departmentLeadApproved',
          render: (_, record: any) => (
            <Space className={styles['cell']}>
              <CheckCircleFilled
                style={{
                  fontSize: 18,
                  color:
                    record.departmentLeadApproved === true
                      ? '#4CAF50'
                      : '#83b05087',
                }}
                onClick={() => approved(record, true)}
              />
              <CloseCircleFilled
                style={{
                  fontSize: 18,
                  color:
                    record.departmentLeadApproved === false
                      ? '#F44336'
                      : '#e8bfbfff',
                }}
                onClick={() => approved(record, false)}
              />
            </Space>
          ),
        },
        {
          title: <span className={styles.title}>סקרצ</span>,
          key: 'teamLeadApproved',
          dataIndex: 'teamLeadApproved',
          render: (status: boolean | null) => {
            let color = 'default';
            if (status === true) {
              color = '#B6D1D9';
              return (
                <div className={styles['cell']}>
                  <Tag
                    className={styles.tags}
                    style={{ backgroundColor: color }}
                  >
                    אושר
                  </Tag>
                </div>
              );
            } else if (status === false) {
              color = '#D9B6B6';
              return (
                <div className={styles['cell']}>
                  <Tag
                    className={styles.tags}
                    style={{ backgroundColor: color }}
                  >
                    לא אושר
                  </Tag>
                </div>
              );
            } else {
              color = '#E3DACB';
              return (
                <div className={styles['cell']}>
                  <Tag
                    className={styles.tags}
                    style={{ backgroundColor: color }}
                  >
                    טרם אושר
                  </Tag>
                </div>
              );
            }
          },
        },
      );
    }

    columns.push({
      title: <span className={styles.title}>סטטוס סופי</span>,
      key: 'status',
      dataIndex: 'status',
      render: (status: string) => {
        let color = 'default';
        if (status === 'approved') {
          color = '#B6D1D9';
          return (
            <div className={styles['cell']}>
              <Tag className={styles.tags} style={{ backgroundColor: color }}>
                אושר
              </Tag>
            </div>
          );
        } else if (status === 'rejected') {
          color = '#D9B6B6';
          return (
            <div className={styles['cell']}>
              <Tag className={styles.tags} style={{ backgroundColor: color }}>
                לא אושר
              </Tag>
            </div>
          );
        } else {
          color = '#E3DACB';
          return (
            <div className={styles['cell']}>
              <Tag className={styles.tags} style={{ backgroundColor: color }}>
                טרם אושר
              </Tag>
            </div>
          );
        }
      },
    });

    return columns;
  };

  const sortedTableData =
    tableData?.slice().sort((a, b) => {
      const dateA = new Date(a.createdAt);
      const dateB = new Date(b.createdAt);
      return dateB.getTime() - dateA.getTime();
    }) || [];
  const columns = getColumns();

  return (
    <ConfigProvider
      theme={{
        components: {
          Table: {
            headerBorderRadius: 0,
            padding: 0,
            borderColor: 'black',
            headerBg: 'rgb(221, 233, 248)',
            colorBorderBg: 'rgb(221, 233, 248)',
            rowHoverBg: 'none',
          },
        },
      }}
    >
      <style>{`
        .ant-table-thead > tr > th::before,
        .ant-table-thead > tr > td::before {
          display: none !important;
        }
      `}</style>
      <div style={{ maxHeight: '47vh', overflowY: 'hidden' }}>
        <Table
          sticky
          className={styles.bordered_table}
          pagination={false}
          columns={columns}
          dataSource={sortedTableData}
        />
      </div>
    </ConfigProvider>
  );
};

export default VacationData;
