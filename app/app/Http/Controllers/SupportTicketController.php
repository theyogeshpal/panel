<?php

namespace App\Http\Controllers;

use App\Models\College;
use App\Models\department;
use App\Models\Employee;
use App\Notifications\TicketCreatedNotification;
use App\Notifications\TicketUpdatedNotification;
use App\Models\SupportTicket;
use App\Models\User;
use App\Models\TicketComments;
use Exception;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;

class SupportTicketController extends Controller
{

	public function ticketId()
	{
		$unique = Str::random(8);

		$check = SupportTicket::where('ticket_code', $unique)->first();

		if ($check) {
			return $this->ticketId();
		}

		return $unique;
	}

	public function index()
	{
		$logged_user = auth()->user();

		$query = SupportTicket::with('college:id,name', 'employee:id,id,first_name,last_name,prefix_id', 'department:id,department_name', 'employee.namePrefix:id,prefix_name');

		if ($logged_user->role_users_id == 1) {
			// Super/System Admin: see all tickets
		} elseif ($logged_user->role_users_id == 3) {
			// College Admin: see tickets of assigned colleges
			if (!empty($logged_user->college_id)) {
				$query->whereIn('company_id', explode(',', $logged_user->college_id));
			}
		} else {
			// Regular employee: see their own submitted tickets
			$query->where('employee_id', $logged_user->id);
		}

		$all_tickets = $query->latest('created_at')->get();

		if (request()->ajax()) {
			return datatables()->of($all_tickets)
				->setRowId(function ($ticket) {
					return $ticket->id;
				})
				->addColumn('company', function ($row) {
					$company_name = $row->college->name ?? ' ';
					$department_name = empty($row->department->department_name) ? '' : $row->department->department_name;
					return $company_name . ' (' . $department_name . ')';
				})
				->addColumn('employee', function ($row) {
					$prefix = optional($row->employee->namePrefix)->prefix_name ?? '';
					$first = optional($row->employee)->first_name ?? '';
					$last = optional($row->employee)->last_name ?? '';
					return trim("$prefix $first $last");
				})
				->addColumn('ticket_details', function ($row) {
					if ($row->ticket_attachment) {
						return $row->ticket_code . '<br><h6><a href="' . route('tickets.downloadTicket', $row->id) . '">' . trans('file.File') . '</a></h6>';
					} else {
						return $row->ticket_code;
					}
				})
				->addColumn('logistic_demand_attachments', function ($row) {
					if ($row->ticket_attachment) {
						return '<a href="' . asset('uploads/ticket_attachments/' . $row->ticket_attachment) . '" 
									target="_blank" 
									class="btn btn-primary btn-sm">
									View
								</a>';
					} else {
						return '-';
					}
				})
				->addColumn('action', function ($data) {

					$button = '';
					$button = '<a id="' . $data->id . '" class="show btn btn-success btn-sm" href="' . route('logistic_demand_status.all_status', $data->id) . '" target="_blank"><i class="dripicons-preview" ></i></a>';
					$button .= '&nbsp;&nbsp;';

					// Edit & Delete allowed only if user has authority role AND ticket is open with authority_status 0
					if ($data->ticket_status === 'open' && $data->is_farwarded != 1 ) {
						$button .= '<button type="button" name="edit" id="' . $data->id . '" class="edit btn btn-primary btn-sm"><i class="dripicons-pencil"></i></button>';
						$button .= '&nbsp;&nbsp;';
						$button .= '<button type="button" name="delete" id="' . $data->id . '" class="delete btn btn-danger btn-sm"><i class="dripicons-trash"></i></button>';
					}

					return $button;
				})
				->rawColumns(['action', 'ticket_details','logistic_demand_attachments'])
				->make(true);
		}


		return view('SupportTicket.index');
	}


	public function store(Request $request)
	{

		$validator = Validator::make(
			$request->only(
				'complaint',
				'subject',

				'ticket_priority',
				'description',
				'ticket_note',
				'ticket_attachments'
			),
			[
				'complaint' => 'required',
				'subject' => 'required',

				'ticket_priority' => 'required',
				'ticket_attachment' => 'nullable|file|max:10240|mimes:jpeg,png,jpg,gif,ppt,pptx,doc,docx,pdf',
			]

		);


		if ($validator->fails()) {
			return response()->json(['errors' => $validator->errors()->all()]);
		}

		$logged_user = auth()->user();


		$user_employee_data = Employee::find($logged_user->id);

		$user_college_id = $user_employee_data->college_id;
		$user_department_id = $user_employee_data->department_id;
		$user_id = $user_employee_data->id;


		$data = [];

		$data['ticket_code'] = $this->ticketId();
		$data['complaint'] = $request->complaint;
		$data['subject'] = $request->subject;
		$data['employee_id'] = $user_id;
		$data['company_id'] = $user_college_id;
		$data['department_id'] = $user_department_id;
		$data['description'] = $request->description;
		$data['ticket_priority'] = $request->ticket_priority;
		$data['ticket_note'] = $request->ticket_note;
		$data['ticket_status'] = $request->ticket_status ?? 'open';

		$data['is_farwarded'] = null;
		$data['farwarded_employee_ids'] = null;
		$data['forwarded_employee_status'] = null;
		$data['forwarded_employee_remarks'] = null;

		$file = $request->ticket_attachments;

		$file_name = null;

		if (isset($file)) {
			$file_name = $data['ticket_code'];
			if ($file->isValid()) {
				$file_name = 'ticket_' . $file_name . '.' . $file->getClientOriginalExtension();
				$file->storeAs('ticket_attachments', $file_name);
				$data['ticket_attachment'] = $file_name;
			}
		}


		$ticket = SupportTicket::create($data);

		// if ($ticket->ticket_status == 'open') {
		// 	$notificable = User::where('role_users_id', 1)
		// 		->orWhere('id', $data['employee_id'])
		// 		->get();

		// 	Notification::send($notificable, new TicketCreatedNotification($ticket));
		// }

		return response()->json(['success' => __('Data Added successfully.')]);
	}

	public function edit($id)
	{
		if (request()->ajax()) {
			$data = SupportTicket::findOrFail($id);
			$departments = department::select('id', 'department_name')
				->where('college_id', $data->company_id)->get();

			$employees = Employee::select('id', 'first_name', 'last_name')->where('department_id', $data->department_id)->where('is_active', 1)->where('exit_date', NULL)->get();

			return response()->json(['data' => $data, 'employees' => $employees, 'departments' => $departments]);
		}
	}

	public function update(Request $request)
	{
		$logged_user = auth()->user();


		$id = $request->hidden_id;

		$validator = Validator::make(
			$request->only(
				'complaint',
				'subject',

				'ticket_priority',
				'description',
				'ticket_note'
			),
			[
				'complaint' => 'required',
				'subject' => 'required',

				'ticket_priority' => 'required',
			]

		);


		if ($validator->fails()) {
			return response()->json(['errors' => $validator->errors()->all()]);
		}

		$logged_user = auth()->user();


		$user_employee_data = Employee::find($logged_user->id);

		$user_college_id = $user_employee_data->college_id;
		$user_department_id = $user_employee_data->department_id;
		$user_id = $user_employee_data->id;

		$data = [];

		$file = $request->file('ticket_attachments');

		if ($file && $file->isValid()) {

			$ticket = SupportTicket::findOrFail($id);

			// Delete old file
			if (!empty($ticket->ticket_attachment)) {
				$file_path = public_path('uploads/ticket_attachments/' . $ticket->ticket_attachment);

				if (file_exists($file_path)) {
					unlink($file_path);
				}
			}

			// Upload new file
			$file_name = 'ticket_' . $ticket->ticket_code . '.' . $file->getClientOriginalExtension();

			$file->move(public_path('uploads/ticket_attachments'), $file_name);

			$data['ticket_attachment'] = $file_name;
		}


		$data['company_id'] = $user_college_id;
		$data['department_id'] = $user_department_id;
		$data['employee_id'] = $user_id;
		$data['subject'] = $request->subject;
		$data['description'] = $request->description;
		$data['ticket_note'] = $request->ticket_note;
		$data['complaint'] = $request->complaint;
		$data['ticket_priority'] = $request->ticket_priority;
		// $data['authority_status'] = 0;

		$data['ticket_status'] = $request->ticket_status ?? 'open';

		$data['is_farwarded'] = null;
		$data['farwarded_employee_ids'] = null;
		$data['forwarded_employee_status'] = null;

		

		SupportTicket::whereId($id)->update($data);

		// $ticket = SupportTicket::findOrFail($id);
		// $employee = $ticket->employee;

		// $notificable = User::where('role_users_id', 1)
		// 	->orWhere('id', $employee->id)
		// 	->get();

		// Notification::send($notificable, new TicketUpdatedNotification($ticket));


		return response()->json(['success' => __('Data is successfully updated')]);
	}


	public function destroy($id)
	{
		if (!env('USER_VERIFIED')) {
			return response()->json(['error' => 'This feature is disabled for demo!']);
		}
		$logged_user = auth()->user();

		// if ($logged_user->can('delete-ticket')) {
		$ticket = SupportTicket::findOrFail($id);
		$file_path = $ticket->ticket_attachment;

		if ($file_path) {
			$file_path = public_path('uploads/ticket_attachments/' . $file_path);
			if (file_exists($file_path)) {
				unlink($file_path);
			}
		}

		$ticket->delete();

		return response()->json(['success' => __('Data is successfully deleted')]);
	}


	public function delete_by_selection(Request $request)
	{
		if (!env('USER_VERIFIED')) {
			return response()->json(['error' => 'This feature is disabled for demo!']);
		}
		$logged_user = auth()->user();


		$ticket_id = $request['ticketIdArray'];
		$tickets = SupportTicket::whereIntegerInRaw('id', $ticket_id)->get();

		foreach ($tickets as $ticket) {
			$file_path = $ticket->ticket_attachment;

			if ($file_path) {
				$file_path = public_path('uploads/ticket_attachments/' . $file_path);
				if (file_exists($file_path)) {
					unlink($file_path);
				}
			}
			$ticket->delete();
		}

		return response()->json(['success' => __('Multi Delete', ['key' => __('Support Ticket')])]);
	}

	// approval 1 start
	public function approval_1_pending()
	{
		$logged_user = auth()->user();

		$employee_data = DB::table('employees')
			->where('id', auth()->user()->id)
			->first();

		$authorities = DB::table('logistic_complaint_authority')
					->whereRaw('FIND_IN_SET(?, I_authority)', [$employee_data->id])
					->select('college_id', 'complaint')
					->get();

		// Get logged-in user's own tickets
		$all_tickets = SupportTicket::leftjoin('employees', 'support_tickets.employee_id', '=', 'employees.id')
			->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
			->leftjoin('colleges', 'support_tickets.company_id', '=', 'colleges.id')
			->leftjoin('departments', 'support_tickets.department_id', '=', 'departments.id')
			->select(
				'support_tickets.*',
				'employees.first_name',
				'employees.last_name',
				'name_prefixes.prefix_name',
				'colleges.name as college_name',
				'departments.department_name as department_name',
			)
			->where(function ($query) use ($authorities) {
				foreach ($authorities as $authority) {
					$query->orWhere(function ($q) use ($authority) {
						$q->where('support_tickets.company_id', $authority->college_id)
						->where('support_tickets.complaint', $authority->complaint);
					});
				}
			})
			->where('support_tickets.ticket_status', 'open')
			->where('support_tickets.is_farwarded', null)
			->latest('created_at')
			->get();

			// dd($all_tickets);


		return view('SupportTicket.approval_1.pending', compact('all_tickets'));
	}


	public function approval_1_edit($id)
	{
		$logged_user = auth()->user();

		

		// Get logged-in user's own tickets
		$all_ticket = SupportTicket::with('college:id,name', 'employee:id,id,first_name,last_name,prefix_id', 'department:id,department_name', 'employee.namePrefix:id,prefix_name')
			->where('id', $id)
			->first();

		$authority = DB::table('logistic_complaint_authority')
			->where('college_id', $all_ticket->company_id)
			->first();

		$employeeIds = !empty($authority->II_authority)
			? explode(',', $authority->II_authority)
			: [];

		$employees = Employee::leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
			->select(
				'employees.*',
				'name_prefixes.prefix_name'
			)
			->whereIn('employees.id', $employeeIds)
			->get();


		return view('SupportTicket.approval_1.edit', compact('all_ticket','employees'));
	}

	public function approval_1_approved()
	{
		$logged_user = auth()->user();

		$employee_data = DB::table('employees')
			->where('id', auth()->user()->id)
			->first();

		$authorities = DB::table('logistic_complaint_authority')
					->whereRaw('FIND_IN_SET(?, I_authority)', [$employee_data->id])
					->select('college_id', 'complaint')
					->get();

		// Get logged-in user's own tickets
		$all_tickets = SupportTicket::leftjoin('employees', 'support_tickets.employee_id', '=', 'employees.id')
			->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
			->leftjoin('colleges', 'support_tickets.company_id', '=', 'colleges.id')
			->leftjoin('departments', 'support_tickets.department_id', '=', 'departments.id')
			->select(
				'support_tickets.*',
				'employees.first_name',
				'employees.last_name',
				'name_prefixes.prefix_name',
				'colleges.name as college_name',
				'departments.department_name as department_name',
			)
			->where(function ($query) use ($authorities) {
				foreach ($authorities as $authority) {
					$query->orWhere(function ($q) use ($authority) {
						$q->where('support_tickets.company_id', $authority->college_id)
						->where('support_tickets.complaint', $authority->complaint);
					});
				}
			})
			->where('support_tickets.is_farwarded', 1)
			->latest('created_at')
			->get();

		return view('SupportTicket.approval_1.approved', compact('all_tickets'));
	}

	public function approval_1_update(Request $request, $id)
	{
		$validator = Validator::make(
			$request->only(
				'farwarded_employee_ids',
			),
			[
				'farwarded_employee_ids' => 'required|array|min:1',
        	    'farwarded_employee_ids.*' => 'exists:employees,id',
			]

		);


		if ($validator->fails()) {
			return response()->json(['errors' => $validator->errors()->all()]);
		}


		$data['is_farwarded'] = 1;
		$data['farwarded_employee_ids'] = implode(',', $request->farwarded_employee_ids);
		$data['forwarded_approved_employee_id'] = auth()->user()->id;


		SupportTicket::whereId($id)->update($data);


		return redirect()->route('logistic_demand_forward.pending')->with('success', 'Logistic Demand Updated Successfully.!');
	}

	// approval 1 end


	// approval 2 start

	public function approval_2_pending()
	{
		$logged_user = auth()->user();

		$employee_data = DB::table('employees')
			->where('id', auth()->id())
			->first();

		$authorities = DB::table('logistic_complaint_authority')
					->whereRaw('FIND_IN_SET(?, II_authority)', [$employee_data->id])
					->select('college_id', 'complaint')
					->get();

		$all_tickets = SupportTicket::leftJoin('employees', 'support_tickets.employee_id', '=', 'employees.id')
			->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
			->leftJoin('colleges', 'support_tickets.company_id', '=', 'colleges.id')
			->leftJoin('departments', 'support_tickets.department_id', '=', 'departments.id')
			->select(
				'support_tickets.*',
				'employees.first_name',
				'employees.last_name',
				'name_prefixes.prefix_name',
				'colleges.name as college_name',
				'departments.department_name as department_name'
			)
			->where(function ($query) use ($authorities) {
				foreach ($authorities as $authority) {
					$query->orWhere(function ($q) use ($authority) {
						$q->where('support_tickets.company_id', $authority->college_id)
						->where('support_tickets.complaint', $authority->complaint);
					});
				}
			})
			->where('support_tickets.ticket_status', 'open')
			->where('support_tickets.is_farwarded', 1)
			->whereRaw('FIND_IN_SET(?, support_tickets.farwarded_employee_ids)', [$employee_data->id])
			->whereNull('support_tickets.forwarded_employee_status')
			->latest('support_tickets.created_at')
			->get();


		return view('SupportTicket.approval_2.pending', compact('all_tickets'));
	}


	public function approval_2_edit($id)
	{
		$logged_user = auth()->user();

		// Get logged-in user's own tickets
		$all_ticket = SupportTicket::where('id', $id)
			->first();


		return view('SupportTicket.approval_2.edit', compact('all_ticket'));
	}

	public function approval_2_update(Request $request, $id)
	{
		$validator = Validator::make(
			$request->only(
				'ticket_status',
				'forwarded_employee_remarks',
			),
			[
				'ticket_status' => 'required',
				'forwarded_employee_remarks' => 'required',
			]

		);


		if ($validator->fails()) {
			return response()->json(['errors' => $validator->errors()->all()]);
		}


		$data['forwarded_employee_status'] =  1;
		$data['ticket_status'] =  $request->ticket_status;
		$data['forwarded_employee_remarks'] =  $request->forwarded_employee_remarks;

		$data['approved_by_employee_id'] = auth()->user()->id;


		SupportTicket::whereId($id)->update($data);


		return redirect()->route('logistic_demand_approval.pending')->with('success', 'Logistic Demand Updated Successfully.!');
	}

	public function approval_2_approved()
	{
		$logged_user = auth()->user();

		$employee_data = DB::table('employees')
			->where('id', auth()->id())
			->first();

		$authorities = DB::table('logistic_complaint_authority')
					->whereRaw('FIND_IN_SET(?, II_authority)', [$employee_data->id])
					->select('college_id', 'complaint')
					->get();

		$all_tickets = SupportTicket::leftJoin('employees', 'support_tickets.employee_id', '=', 'employees.id')
			->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
			->leftJoin('colleges', 'support_tickets.company_id', '=', 'colleges.id')
			->leftJoin('departments', 'support_tickets.department_id', '=', 'departments.id')
			->select(
				'support_tickets.*',
				'employees.first_name',
				'employees.last_name',
				'name_prefixes.prefix_name',
				'colleges.name as college_name',
				'departments.department_name as department_name'
			)
			->where(function ($query) use ($authorities) {
				foreach ($authorities as $authority) {
					$query->orWhere(function ($q) use ($authority) {
						$q->where('support_tickets.company_id', $authority->college_id)
						->where('support_tickets.complaint', $authority->complaint);
					});
				}
			})
			->where('support_tickets.is_farwarded', 1)
			->whereRaw('FIND_IN_SET(?, support_tickets.farwarded_employee_ids)', [$employee_data->id])
			->where('support_tickets.forwarded_employee_status',1)
			->latest('support_tickets.created_at')
			->get();

		return view('SupportTicket.approval_2.approved', compact('all_tickets'));
	}

	// approval 2 end

	public function all_status($id)
	{
		$logged_user = auth()->user();

		// Get logged-in user's own tickets
		$data = SupportTicket::leftjoin('employees', 'support_tickets.employee_id', '=', 'employees.id')
			->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
			->leftjoin('colleges', 'support_tickets.company_id', '=', 'colleges.id')
			->leftjoin('departments', 'support_tickets.department_id', '=', 'departments.id')
			->select(
				'support_tickets.*',
				'employees.first_name',
				'employees.last_name',
				'name_prefixes.prefix_name',
				'colleges.name as college_name',
				'departments.department_name as department_name',
			)
			->where('support_tickets.id', $id)
			->first();


		return view('SupportTicket.status', compact('data'));
	}

	public function download($id)
	{

		$file = SupportTicket::findOrFail($id);

		$file_path = $file->ticket_attachment;

		$download_path = public_path("uploads/ticket_attachments/" . $file_path);

		if (file_exists($download_path)) {
			$response = response()->download($download_path);

			return $response;
		} else {
			return abort('404', __('File not Found'));
		}
	}



}
